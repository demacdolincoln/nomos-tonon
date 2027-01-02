/**
 * SelectionStore — seleção de elementos na partitura (compassos, notas, pausas).
 *
 * Estado efêmero em memória: não pertence ao `Score`, não é persistido nem exportado
 * (ADR-003, ADR-010). O tipo `SelectionItem` vem do renderizador de seleção para haver
 * uma única representação.
 */
import { useCallback, useState } from "react";
import { toggleSelection, type SelectionItem } from "../services/render/selection";

export type { SelectionItem } from "../services/render/selection";

export interface SelectionState {
  selected: SelectionItem[];
}

export const EMPTY_SELECTION: SelectionState = { selected: [] };

/** Hook de seleção: guarda a seleção atual e oferece as operações usuais. */
export function useSelection() {
  const [selection, setSelection] = useState<SelectionItem[]>([]);

  const clear = useCallback(() => setSelection([]), []);

  /** Clique num compasso: sem Shift seleciona só ele (ou limpa se repetido); com Shift alterna. */
  const selectMeasure = useCallback((measure: number, staff: number, additive: boolean) => {
    setSelection((list) => {
      const item: SelectionItem = { kind: "measure", measure, staff };
      if (additive) return toggleSelection(list, item);
      const only = list.length === 1 && list[0]?.kind === "measure" &&
        list[0].measure === measure && list[0].staff === staff;
      return only ? [] : [item];
    });
  }, []);

  const toggle = useCallback((item: SelectionItem) => {
    setSelection((list) => toggleSelection(list, item));
  }, []);

  /** Define a seleção como um conjunto de compassos em ordem crescente, sem repetição. */
  const selectMeasures = useCallback((measures: readonly number[]) => {
    setSelection([...new Set(measures)].sort((a, b) => a - b)
      .map((measure) => ({ kind: "measure" as const, measure, staff: 0 })));
  }, []);

  return { selection, clear, selectMeasure, toggle, selectMeasures };
}
