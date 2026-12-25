import type { Measure, Note } from "../../core/model/score";

/** O que o alphaTab informa ao clicar numa nota; ticks na escala interna dele (960 por semínima). */
export interface NoteHit {
  measure: number;
  offset: number;
  barDuration: number;
  pitch: number;
  /** Numeração do modelo: 1 é a corda mais aguda. */
  string?: number;
  fret?: number;
}

/** Acha a nota do modelo correspondente à nota clicada na pauta/tablatura do alphaTab. */
export function locateNote(notes: readonly Note[], measures: readonly Measure[], hit: NoteHit): string | null {
  const measure = measures[hit.measure];
  if (!measure || hit.barDuration <= 0) return null;
  const start = measure.start + (hit.offset / hit.barDuration) * measure.duration;
  const candidates = notes.filter((n) => Math.abs(n.start - start) <= 4 && n.pitch === hit.pitch);
  const exact = hit.string === undefined
    ? undefined
    : candidates.find((n) => n.string === hit.string && (hit.fret === undefined || n.fret === hit.fret));
  return (exact ?? candidates[0])?.id ?? null;
}
