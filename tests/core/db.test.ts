import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { StoreName } from "../../src/services/storage/db";
import { get, put, del } from "../../src/services/storage/db";

const STORES: StoreName[] = ["projects", "viewState", "preferencesState", "selectionState"];

interface MockObjectStore {
  get: (key: string) => { result: unknown; onsuccess: (() => void) | null; onerror: (() => void) | null };
  put: (val: unknown, key: string) => void;
  delete: (key: string) => void;
}

interface MockTransaction {
  objectStore: (name: string) => MockObjectStore;
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
}

interface MockDB {
  objectStoreNames: { contains: (name: string) => boolean };
  createObjectStore: (name: string) => void;
  transaction: (storeName: string, mode: string) => MockTransaction;
  close: () => void;
}

interface MockRequest {
  result: MockDB;
  onupgradeneeded: ((db: MockDB) => void) | null;
  onsuccess: ((event: { target: { result: MockDB } }) => void) | null;
  onerror: ((event: Event) => void) | null;
}

function mockIndexedDB() {
  const stores = new Map<string, Map<string, unknown>>();

  const storeNames: string[] = [];
  let closed = false;
  const db: MockDB = {
    objectStoreNames: {
      contains: (name: string) => storeNames.includes(name),
    },
    createObjectStore: (name: string) => {
      stores.set(name, new Map());
      storeNames.push(name);
    },
    transaction: (storeName: string, _mode: string): MockTransaction => {
      void _mode;
      if (closed) {
        const err = new Error("The database connection is closing.");
        err.name = "InvalidStateError";
        throw err;
      }
      const store = stores.get(storeName)!;
      const tx: MockTransaction = {
        objectStore: () => ({
          get: (key: string) => {
            const req = { result: store.get(key), onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
            Promise.resolve().then(() => { if (req.onsuccess) req.onsuccess(); });
            return req;
          },
          put: (val: unknown, key: string) => { store.set(key, val); },
          delete: (key: string) => { store.delete(key); },
        }),
        oncomplete: null,
        onerror: null,
      };
      Promise.resolve().then(() => { if (tx.oncomplete) tx.oncomplete(); });
      return tx;
    },
    close: () => { closed = true; },
  };

  const request: MockRequest = {
    result: db,
    onupgradeneeded: null,
    onsuccess: null,
    onerror: null,
  };

  const open = vi.fn().mockImplementation(() => {
    setTimeout(() => {
      if (request.onupgradeneeded) request.onupgradeneeded(db);
      if (request.onsuccess) request.onsuccess({ target: { result: db } });
    }, 0);
    return request;
  });

  (globalThis as unknown as { indexedDB?: { open: (...args: unknown[]) => unknown } }).indexedDB = {
    open: open as unknown as (...args: unknown[]) => unknown,
  };

  return { stores, open };
}

async function putAndRun(store: StoreName, key: string, value: unknown) {
  const p = put(store, key, value);
  vi.runAllTimers();
  await p;
}

async function getAndRun(store: StoreName, key: string) {
  const p = get(store, key);
  vi.runAllTimers();
  return await p;
}

describe("banco compartilhado IndexedDB (item 2.8)", () => {
  let restore: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    const original = (globalThis as unknown as { indexedDB?: { open: (...args: unknown[]) => unknown } }).indexedDB;
    restore = () => { (globalThis as unknown as { indexedDB?: { open: (...args: unknown[]) => unknown } }).indexedDB = original; };
  });

  afterEach(() => {
    vi.useRealTimers();
    restore();
    delete (globalThis as unknown as { indexedDB?: { open: (...args: unknown[]) => unknown } }).indexedDB;
    vi.resetModules();
  });

  it("cria todos os stores (projects, viewState, preferencesState, selectionState) em um único onupgradeneeded", async () => {
    const { stores, open } = mockIndexedDB();

    await putAndRun("projects", "atual", {
      version: 1,
      project: {
        name: "x",
        score: { measures: [], tempos: [], tracks: [], sections: [], annotations: [] },
        octave: "original",
        tuning: "Padrão",
        edits: {},
      },
    });

    // Versão >= 2 garante upgrade de bancos v1 antigos (que tinham só um store)
    expect(open).toHaveBeenCalledWith("nomos-tonon", expect.any(Number));
    expect(open.mock.calls[0]![1] as number).toBeGreaterThanOrEqual(2);

    // Todos os quatro stores devem existir
    for (const store of STORES) {
      expect(stores.has(store)).toBe(true);
    }

    // Leitura/gravação funcionam em qualquer store
    await putAndRun("viewState", "atual", { scoreBackground: "paper" });
    await putAndRun("preferencesState", "atual", { theme: "claro", scoreBackground: null, tuningName: "Padrão", capo: 0 });

    expect(await getAndRun("viewState", "atual")).toEqual({ scoreBackground: "paper" });
    expect(await getAndRun("preferencesState", "atual")).toEqual({
      theme: "claro",
      scoreBackground: null,
      tuningName: "Padrão",
      capo: 0,
    });

    const p = del("viewState", "atual");
    vi.runAllTimers();
    await p;
    expect(await getAndRun("viewState", "atual")).toBeUndefined();
  });
});
