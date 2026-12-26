import { useCallback, useEffect, useRef, useState } from "react";

export type StoreKey = "viewState" | "selectionState" | "preferencesState";

async function getFromIndexedDB(key: StoreKey): Promise<unknown> {
  return new Promise((resolve) => {
    const open = indexedDB.open("nomos-tonon", 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (key === "viewState" && !db.objectStoreNames.contains("viewState"))
        db.createObjectStore("viewState");
      if (key === "selectionState" && !db.objectStoreNames.contains("selectionState"))
        db.createObjectStore("selectionState");
      if (key === "preferencesState" && !db.objectStoreNames.contains("preferencesState"))
        db.createObjectStore("preferencesState");
    };
    open.onsuccess = () => {
      const db = open.result;
      if (db.objectStoreNames.contains(key)) {
        const tx = db.transaction(key, "readonly");
        const req = tx.objectStore(key).get("atual");
        req.onsuccess = () => resolve(req.result);
        tx.oncomplete = () => db.close();
      } else {
        resolve(null);
        db.close();
      }
    };
    open.onerror = () => { resolve(null); open.result.close(); };
  });
}

async function saveToIndexedDB(key: StoreKey, value: unknown) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("nomos-tonon", 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (key === "viewState" && !db.objectStoreNames.contains("viewState")) db.createObjectStore("viewState");
      if (key === "selectionState" && !db.objectStoreNames.contains("selectionState")) db.createObjectStore("selectionState");
      if (key === "preferencesState" && !db.objectStoreNames.contains("preferencesState")) db.createObjectStore("preferencesState");
    };
    open.onsuccess = () => {
      const db = open.result;
      if (db.objectStoreNames.contains(key)) {
        const tx = db.transaction(key, "readwrite");
        tx.objectStore(key).put(value, "atual");
        tx.oncomplete = () => { resolve(undefined); db.close(); };
        tx.onerror = () => { reject(tx.error); db.close(); };
      } else { resolve(undefined); db.close(); }
    };
    open.onerror = () => { reject(open.error); open.result.close(); };
  });
}

/**
 * React hook que lê do IndexedDB ao montar e fornece um setter estável.
 * O valor inicial é carregado uma vez; o `set` é estável (useCallback),
 * evitando loops infinitos em useEffect que dependem dele.
 */
export function useStore(key: StoreKey) {
  const [value, setValue] = useState<unknown>(undefined);
  const loaded = useRef(false);

  // Lê o valor inicial apenas uma vez
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    getFromIndexedDB(key).then((val) => {
      setValue(val);
    });
  }, [key]);

  // Setter estável: mesma referência de função entre renders
  const set = useCallback(async (newValue: unknown) => {
    setValue(newValue);
    await saveToIndexedDB(key, newValue);
  }, [key]);

  return { value, set };
}