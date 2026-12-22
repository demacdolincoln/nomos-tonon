import { diatonicChords, MODES, type Mode } from "./theory";

export const functions = (mode: Mode): string[] | null =>
  mode === "ionian" ? [..."TSTSDTD"] : mode === "aeolian" ? [..."TSTSDSD"] : null;

export function secondaryDominantChords(tonic: number, mode: Mode) {
  const chords = diatonicChords(tonic, mode);
  return chords.flatMap((chord, target) => {
    if (target === 0 || /[°+]$/.test(chord.name)) return [];
    const root = ((chord.tones[0] ?? 0) + 7) % 12;
    // grafa a raiz como no tom atual
    const spelled = chords.find((c) => c.tones[0] === root)?.name.replace(/[m°+]$/, "")
      ?? diatonicChords(root, "ionian")[0]?.name ?? "";
    return [{ name: `${spelled}7`, tones: [0, 4, 7, 10].map((s) => (root + s) % 12), target }];
  });
}

export const secondaryDominants = (tonic: number, mode: Mode): string[] => {
  const chords = diatonicChords(tonic, mode);
  return secondaryDominantChords(tonic, mode).map((d) => `${d.name}→${chords[d.target]?.name}`);
};

export function borrowedChords(tonic: number, mode: Mode) {
  const major = MODES[mode][2] === 4;
  const source = diatonicChords(tonic, major ? "aeolian" : "ionian");
  return (major ? [3, 5, 6] : [0, 3, 4]).map((i) => {
    const chord = source[i]!;
    return { name: chord.name, tones: chord.tones, numeral: (major && i > 3 ? "♭" : "") + chord.numeral };
  });
}

/** Positivo = sustenidos; negativo = bemóis. */
export function keySignature(tonic: number, mode: Mode): number {
  const parent = (tonic - MODES.ionian[Object.keys(MODES).indexOf(mode)]! + 12) % 12;
  const i = (parent * 7) % 12;
  return i <= 6 ? i : i - 12;
}
