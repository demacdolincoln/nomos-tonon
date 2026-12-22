/** Posição no braço: [índice da corda (0 = 6ª), casa]. */
export type Position = [number, number];

export function notesPerString(tuning: readonly number[], pcs: number[], start: number, per: number, maxFret: number): Position[] {
  const result: Position[] = [];
  let last = -1;
  for (const [s, open] of tuning.entries()) {
    const frets = Array.from({ length: maxFret + 1 }, (_, f) => f).filter((f) => pcs.includes((open + f) % 12));
    const from = s === 0 ? start : frets.findIndex((f) => open + f > last);
    const taken = from < 0 ? [] : frets.slice(from, from + per);
    if (taken.length < per) break;
    taken.forEach((f) => result.push([s, f]));
    last = open + (taken[per - 1] ?? 0);
  }
  return result;
}

const CAGED: [number, number][] = [[0, 3], [2, 5], [4, 8], [7, 10], [9, 12]];

/** Janelas aproximadas (pendência P4). */
export function cagedWindows(shape: number, parentPc: number, maxFret: number): [number, number][] {
  const [a, b] = CAGED[shape] ?? [0, 3];
  const start = (a + parentPc) % 12;
  return [start, start + 12].filter((s) => s + b - a <= maxFret).map((s) => [s, s + b - a]);
}

/** Casas mostradas na visão de celular (theory.md, 7.5). */
export function compactRange(frets: number[]): [number, number] {
  if (frets.length === 0) return [0, 4];
  const low = Math.min(...frets);
  return [low <= 2 ? 0 : low, Math.max(...frets)];
}
