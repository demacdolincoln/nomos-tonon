import type { Note } from "./score";

export const GRID = 60; // fusa; quiálteras ainda não são tratadas
/** Duração em ticks, nome MusicXML, tem ponto. */
const VALUES: [number, string, boolean][] = [
  [1920, "whole", false], [1440, "half", true], [960, "half", false], [720, "quarter", true], [480, "quarter", false],
  [360, "eighth", true], [240, "eighth", false], [180, "16th", true], [120, "16th", false], [60, "32nd", false],
];
const snap = (tick: number) => Math.round(tick / GRID) * GRID;

export interface Span { start: number; end: number; notes: Note[] }
export interface Item {
  start: number; length: number; type: string; dot: boolean;
  rest: boolean;
  tied: boolean; // continua a figura anterior
  tieNext: boolean;
  notes: Note[];
}

/** Grupos de uma voz, ajustados à grade e sem sobreposição. */
export function spans(notes: Note[]): Span[] {
  const byStart = new Map<number, Span>();
  for (const note of notes) {
    const start = snap(note.start);
    const end = Math.max(start + GRID, snap(note.start + note.duration));
    const span = byStart.get(start) ?? { start, end, notes: [] };
    span.end = Math.min(span.end, end);
    span.notes.push(note);
    byStart.set(start, span);
  }
  const list = [...byStart.values()].sort((a, b) => a.start - b.start);
  list.forEach((span, i) => { span.end = Math.min(span.end, list[i + 1]?.start ?? span.end); });
  return list;
}

/** Figuras e pausas de uma voz num compasso. */
export function measureRhythm(list: Span[], from: number, to: number): Item[] {
  const items: Item[] = [];
  const fill = (begin: number, end: number, span?: Span) => {
    for (let at = begin; at < end; ) {
      const [length, type, dot] = VALUES.find(([v]) => v <= end - at) ?? VALUES[VALUES.length - 1]!;
      items.push({
        start: at, length, type, dot, rest: !span, notes: span?.notes ?? [],
        tied: !!span && at > span.start, tieNext: !!span && at + length < span.end,
      });
      at += length;
    }
  };
  let cursor = from;
  for (const span of list.filter((s) => s.end > from && s.start < to)) {
    const begin = Math.max(span.start, from);
    fill(cursor, begin);
    fill(begin, Math.min(span.end, to), span);
    cursor = Math.min(span.end, to);
  }
  fill(cursor, to);
  return items;
}

/** Colcheias ou menores, vizinhas e no mesmo tempo, unidas por barra. */
export function beamGroups(items: Item[], from: number, beat: number): Item[][] {
  const groups: Item[][] = [];
  let previous: Item | undefined;
  for (const item of items) {
    if (!item.rest && item.length < 480) {
      const joins = previous && !previous.rest && previous.length < 480 &&
        Math.floor((previous.start - from) / beat) === Math.floor((item.start - from) / beat);
      if (joins) groups.at(-1)!.push(item);
      else groups.push([item]);
    }
    previous = item;
  }
  return groups.filter((g) => g.length > 1);
}
