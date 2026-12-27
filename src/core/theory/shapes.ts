import { STANDARD } from "./theory";

const x = null;
// Por qualidade: [nome, pc da corda solta da raiz, deslocamentos da 6ª à 1ª].
const SHAPES: Record<string, [string, number, (number | null)[]][]> = {
  "": [["E", 4, [0, 2, 2, 1, 0, 0]], ["A", 9, [x, 0, 2, 2, 2, 0]], ["D", 2, [x, x, 0, 2, 3, 2]]],
  m: [["Em", 4, [0, 2, 2, 0, 0, 0]], ["Am", 9, [x, 0, 2, 2, 1, 0]], ["Dm", 2, [x, x, 0, 2, 3, 1]]],
  "°": [["D", 2, [x, x, 0, -2, -3, -2]]],
};

export function chordShapes(tuning: readonly number[], root: number, quality: string, capo = 0) {
  return (SHAPES[quality] ?? []).map(([name, openPc, offsets]) => {
    let n = (root - openPc + 12) % 12;
    if (quality === "°" && n < 4) n += 12;
    const frets = offsets.map((offset, i) => {
      if (offset === null) return -1;
      const fret = (STANDARD[i] ?? 0) + n + offset - (tuning[i] ?? 0) - capo;
      return fret < 0 || fret > 15 ? -1 : fret;
    });
    return { name, frets };
  });
}
