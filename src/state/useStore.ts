import { useCallback, useEffect, useRef, useState } from "react";
import { del, get, put } from "../services/storage/db";

export type StoreKey = "viewState" | "selectionState" | "preferencesState";

/**
 * React hook que lê do IndexedDB ao montar e fornece um setter estável.
 * O valor inicial é carregado uma vez; o `set` é estável (useCallback),
 * evitando loops infinitos em useEffect que dependem dele.
 *
 * Todos os stores usam a conexão única de IndexedDB em src/services/storage/db,
 * que cria todos os object stores (projects, viewState, preferencesState,
 * selectionState) em um único onupgradeneeded.
 */
export function useStore(key: StoreKey) {
  const [value, setValue] = useState<unknown>(undefined);
  const loaded = useRef(false);

  // Lê o valor inicial apenas uma vez
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    get<unknown>(key, "atual").then((val) => {
      setValue(val);
    });
  }, [key]);

  // Setter estável: mesma referência de função entre renders
  const set = useCallback(async (newValue: unknown) => {
    setValue(newValue);
    await put(key, "atual", newValue);
  }, [key]);

  const remove = useCallback(async () => {
    setValue(undefined);
    await del(key, "atual");
  }, [key]);

  return { value, set, remove };
}
