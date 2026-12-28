import { diatonicChords, type Mode } from "./theory";

export interface Progression {
  /** Rótulo em graus, ex.: "I–V–vi–IV". */
  id: string;
  /** Graus 0..6 do campo harmônico (0 = I). */
  degrees: number[];
}

/** Progressões usuais (lista editável; ponto de partida para o item 7.11). */
export const PROGRESSIONS: Progression[] = [
  { id: "I–V–vi–IV", degrees: [0, 4, 5, 3] },
  { id: "I–IV–V–I", degrees: [0, 3, 4, 0] },
  { id: "vi–IV–I–V", degrees: [5, 3, 0, 4] },
  { id: "ii–V–I", degrees: [1, 4, 0] },
  { id: "i–VI–III–VII", degrees: [0, 5, 2, 6] },
];

/** Resolve os graus de uma progressão nos acordes do campo do tom. */
export function resolveProgression(tonic: number, mode: Mode, progression: Progression) {
  const chords = diatonicChords(tonic, mode);
  return progression.degrees.flatMap((degree) => {
    const chord = chords[degree];
    return chord ? [chord] : [];
  });
}
