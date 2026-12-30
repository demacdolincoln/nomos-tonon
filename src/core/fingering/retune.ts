import { arrange } from "../model/arrange";
import type { Note, Tuning } from "../model/score";
import { positionPitch, reconcileEdits, type Position } from "./edits";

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
 * Concilia as posições manuais com uma nova afinação, capo e/ou oitava global.
 *
 * As alturas são preservadas. Para cada posição manual:
 * 1. se ainda soa a altura da nota, permanece;
 * 2. senão, a nota continua na mesma corda com a casa ajustada, se couber (ex.: o capo desloca
 *    todas as casas; Drop D muda a corda 6);
 * 3. senão, a posição manual deixa de ser restrição: sai de `edits`, é devolvida em
 *    `incompatible` (para quem chama avisar) e o algoritmo de sugestão escolhe a nova
 *    corda/casa pelo contexto, ou deixa a nota fora da tablatura se nada a alcança.
 * Nada é descartado em silêncio. Confere as notas de todas as trilhas, não só a ativa.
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
  const byId = new Map(notes.map((note) => [note.id, note]));
  const adapted: Record<string, Position> = {};
  for (const [id, position] of Object.entries(edits)) {
    adapted[id] = sameStringPosition(byId.get(id), position, tuning, capo);
  }
  return reconcileEdits(notes, adapted, tuning, capo);
}

/** A própria posição se ainda soa a nota; senão a casa que soa a nota na mesma corda; senão a original. */
function sameStringPosition(note: Note | undefined, position: Position, tuning: Tuning, capo: number): Position {
  if (!note || positionPitch(position, tuning, capo) === note.pitch) return position;
  const open = tuning.strings[tuning.strings.length - position.string];
  const candidate = { string: position.string, fret: note.pitch - (open ?? Number.NaN) - capo };
  return positionPitch(candidate, tuning, capo) === note.pitch ? candidate : position;
}
