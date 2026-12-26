/** Estado de reprodução em ticks: usado para achar o compasso e as batidas ativas. */
export interface TimedMeasure {
  start: number;
  duration: number;
}

export interface TimedItem {
  id: number;
  start: number;
  duration: number;
}

/** Índice do compasso que contém o tick (início inclusivo, fim exclusivo), ou null fora da peça. */
export function measureAtTick(measures: readonly TimedMeasure[], tick: number): number | null {
  for (let i = 0; i < measures.length; i++) {
    const measure = measures[i]!;
    if (tick >= measure.start && tick < measure.start + measure.duration) return i;
  }
  return null;
}

/** Ids dos itens ativos no tick (início inclusivo, fim exclusivo), em ordem estável. */
export function activeIdsAt(items: readonly TimedItem[], tick: number): number[] {
  const ids: number[] = [];
  for (const item of items) {
    if (item.duration > 0 && tick >= item.start && tick < item.start + item.duration) ids.push(item.id);
  }
  return ids.sort((a, b) => a - b);
}
