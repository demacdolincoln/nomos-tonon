import { createProjectStore } from "./projects";

/** Uma operação em IndexedDB; um só projeto guardado. */
function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("nomos-tonon", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("projects");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction("projects", mode);
      const request = action(transaction.objectStore("projects"));
      transaction.oncomplete = () => { open.result.close(); resolve(request.result); };
      transaction.onabort = () => { open.result.close(); reject(transaction.error); };
    };
  });
}

export const projects = createProjectStore({
  get: () => run("readonly", (s) => s.get("atual")),
  set: async (value) => { await run("readwrite", (s) => s.put(value, "atual")); },
  clear: async () => { await run("readwrite", (s) => s.delete("atual")); },
});
export type { Project } from "./projects";
