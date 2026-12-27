/** Faixas contíguas de compassos selecionados, em ticks do alphaTab. */
export interface TickSpan {
  startTick: number;
  endTick: number;
}

export interface MeasuredBar {
  start: number;
  duration: number;
}

/**
 * Item de seleção na partitura: compasso inteiro, batida/pausa ou nota individual.
 * Os campos de batida/nota identificam o elemento no modelo do alphaTab (staff, voz, batida
 * e índice da nota dentro da batida), não a posição em pixels.
 */
export type SelectionItem =
  | { kind: "measure"; measure: number; staff: number }
  | { kind: "beat"; measure: number; staff: number; voice: number; beat: number }
  | { kind: "note"; measure: number; staff: number; voice: number; beat: number; note: number };

export function selectionKey(item: SelectionItem): string {
  switch (item.kind) {
    case "measure": return `m:${item.measure}:${item.staff}`;
    case "beat": return `b:${item.measure}:${item.staff}:${item.voice}:${item.beat}`;
    case "note": return `n:${item.measure}:${item.staff}:${item.voice}:${item.beat}:${item.note}`;
  }
}

/** Alterna um elemento na seleção, sem duplicar. */
export function toggleSelection(selected: readonly SelectionItem[], item: SelectionItem): SelectionItem[] {
  const key = selectionKey(item);
  const index = selected.findIndex((current) => selectionKey(current) === key);
  if (index >= 0) return selected.filter((_, i) => i !== index);
  return [...selected, item];
}

/** Compassos tocados/afetados pela seleção, sem repetição e na ordem em que entraram. */
export function measuresOf(selected: readonly SelectionItem[]): number[] {
  const seen = new Set<number>();
  const measures: number[] = [];
  for (const item of selected) {
    if (seen.has(item.measure)) continue;
    seen.add(item.measure);
    measures.push(item.measure);
  }
  return measures;
}

/** O único compasso envolvido na seleção, ou null se não houver nenhum ou houver vários. */
export function singleMeasure(selected: readonly SelectionItem[]): number | null {
  const measures = measuresOf(selected);
  return measures.length === 1 ? measures[0]! : null;
}

/** Junta compassos vizinhos numa só faixa e ignora índices inválidos ou repetidos. */
export function selectionSpans(selected: readonly number[], bars: readonly MeasuredBar[]): TickSpan[] {
  const spans = [...new Set(selected)]
    .filter((i) => Number.isInteger(i) && i >= 0 && i < bars.length)
    .sort((a, b) => a - b)
    .map((i) => ({ startTick: bars[i]!.start, endTick: bars[i]!.start + bars[i]!.duration }))
    .sort((a, b) => a.startTick - b.startTick);
  const merged: TickSpan[] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span.startTick <= last.endTick) last.endTick = Math.max(last.endTick, span.endTick);
    else merged.push({ ...span });
  }
  return merged;
}
