/**
 * SelectionStore — seleção de elementos na partitura (compassos, notas, pausas).
 * Estado efêmero que pode ser persistido opcionalmente, mas que não faz parte
 * do Score exportável.
 */
export interface SelectionItem {
  id: string;
  type: "measure" | "note" | "rest" | "beat";
  measure: number;
  staff?: number;
  additive?: boolean;
}

export interface SelectionState {
  selected: SelectionItem[];
  // Elementos que estão em modo de adição (Shift+clique)
  additive: SelectionItem[];
}

export const SELECTION_KEY = "selectionState";