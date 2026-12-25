/** Faixas contíguas de compassos selecionados, em ticks do alphaTab. */
export interface TickSpan {
  startTick: number;
  endTick: number;
}

export interface MeasuredBar {
  start: number;
  duration: number;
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
