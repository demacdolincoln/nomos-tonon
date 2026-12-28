import type { Note } from "../model/score";

export interface FretboardMarker {
  note: Note;
  string: number;
  fret: number;
}

export interface FretboardHighlight {
  markers: FretboardMarker[];
  /** Menor casa entre as notas posicionadas. */
  first: number;
  /** Maior casa entre as notas posicionadas. */
  last: number;
}

/**
 * Posições válidas das notas na faixa do braço e a região de casas que elas ocupam.
 * Notas sem corda/casa ou fora dos limites do braço são ignoradas.
 */
export function fretboardHighlight(notes: readonly Note[], maxFret = 19): FretboardHighlight | null {
  const markers: FretboardMarker[] = [];
  for (const note of notes) {
    const { string, fret } = note;
    if (string === undefined || fret === undefined) continue;
    if (!Number.isInteger(string) || string < 1 || string > 6) continue;
    if (!Number.isInteger(fret) || fret < 0 || fret > maxFret) continue;
    markers.push({ note, string, fret });
  }
  if (markers.length === 0) return null;
  const frets = markers.map((marker) => marker.fret);
  return { markers, first: Math.min(...frets), last: Math.max(...frets) };
}
