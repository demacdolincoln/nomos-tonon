import { arrange } from "../model/arrange";
import type { Note, Tuning } from "../model/score";
import { reconcileEdits, type Position } from "./edits";

export interface RetuneInput {
  /** Notas de cada trilha como estão no arquivo (sem a oitava global aplicada). */
  tracks: readonly (readonly Note[])[];
  /** Trilha em edição: só nela valem os baixos acrescentados e as notas removidas. */
  track: number;
  added: readonly Note[];
  removed: readonly string[];
  /** Semitons somados às notas do arquivo (oitava global). Os baixos acrescentados não a acompanham. */
  octaveShift: number;
}

/**
 * Concilia as posições manuais com uma nova afinação e/ou oitava global.
 *
 * As alturas são preservadas: posição que ainda soa a altura da nota permanece; as demais saem
 * de `edits` (a nota volta a ser sugerida pelo custo) e são devolvidas em `incompatible`, para
 * quem chama avisar. Confere as notas de todas as trilhas, não só a ativa.
 */
export function retuneEdits(
  input: RetuneInput,
  edits: Readonly<Record<string, Position>>,
  tuning: Tuning,
  capo = 0,
): { edits: Record<string, Position>; incompatible: string[] } {
  const notes = input.tracks.flatMap((trackNotes, index) => {
    const shifted = trackNotes.map((n) => ({ ...n, pitch: n.pitch + input.octaveShift }));
    return index === input.track ? arrange(shifted, [...input.added], [...input.removed]) : shifted;
  });
  return reconcileEdits(notes, edits, tuning, capo);
}
