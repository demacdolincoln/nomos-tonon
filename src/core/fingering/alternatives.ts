import type { Note, Tuning } from "../model/score";
import { MAX_FRET } from "./suggest";

export interface FingeringSpot {
  string: number;
  fret: number;
}

export interface ChordShape {
  name: string;
  frets: number[];
}

/**
 * Posições de uma forma de acorde (cordas 6..1, -1 = não toca) aplicadas
 * às notas do compasso que tenham exatamente a mesma altura que a forma soa.
 * Não altera notas fora da forma; o chamador decide se grava as edições.
 */
export function chordShapeEdits(
  notes: readonly Note[],
  frets: readonly number[],
  tuning: Tuning,
  capo: number,
  maxFret = MAX_FRET,
): Record<string, FingeringSpot> {
  const positions = frets.flatMap((fret, i) => (fret >= 0 ? [{ string: 6 - i, fret }] : []));
  const edits: Record<string, FingeringSpot> = {};
  for (const note of notes) {
    for (const spot of positions) {
      const open = tuning.strings[6 - spot.string];
      if (open === undefined || spot.fret > maxFret - capo) continue;
      if (open + capo + spot.fret === note.pitch) {
        edits[note.id] = spot;
        break;
      }
    }
  }
  return edits;
}
