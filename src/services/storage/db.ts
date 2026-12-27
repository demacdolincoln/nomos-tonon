/**
 * Conexão única e compartilhada com o IndexedDB "nomos-tonon" (ADR-015).
 *
 * Problema corrigido: `services/storage` (projeto) e `state/useStore`
 * (viewState/preferências/seleção) abriam o mesmo banco na versão 1 e cada um
 * criava apenas o seu próprio object store no `onupgradeneeded`. Quem abrisse
 * primeiro deixava o outro sem store, e fundo/preferências não persistiam.
 *
 * Aqui todos os stores são criados em um único `onupgradeneeded` e a conexão
 * é reusada entre os módulos.
 */

const DB_NAME = "nomos-tonon";
const DB_VERSION = 1;

/** Todos os object stores do aplicativo, criados de uma só vez. */
const STORES = ["projects", "viewState", "preferencesState", "selectionState"] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName);
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { dbPromise = null; reject(request.error); };
  });
  return dbPromise;
}

/** Lê um valor de um store. Devolve undefined quando não há chave. */
export function get<T>(store: StoreName, key: string): Promise<T | undefined> {
  return openDb().then((db) => new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    tx.oncomplete = () => db.close();
    tx.onerror = () => reject(tx.error);
  }));
}

/** Grava um valor num store (chave fixa "atual"). */
export function put<T>(store: StoreName, key: string, value: T): Promise<void> {
  return openDb().then((db) => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => { resolve(undefined); db.close(); };
    tx.onerror = () => reject(tx.error);
  }));
}

/** Apaga a chave de um store. */
export function del(store: StoreName, key: string): Promise<void> {
  return openDb().then((db) => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => { resolve(undefined); db.close(); };
    tx.onerror = () => reject(tx.error);
  }));
}
