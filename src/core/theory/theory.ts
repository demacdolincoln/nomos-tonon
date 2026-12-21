export const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
};
export type Mode = keyof typeof MODES;
/** MIDI, da corda 6 à 1. */
export const STANDARD: readonly number[] = [40, 45, 50, 55, 59, 64];
const SHARPS = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
const FLATS = "C D♭ D E♭ E F G♭ G A♭ A B♭ B".split(" ");

export function noteName(pc: number, tonic: number, mode: Mode): string {
  const degree = Object.keys(MODES).indexOf(mode);
  const parent = (tonic - (MODES.ionian[degree] ?? 0) + 12) % 12;
  return ((parent * 7) % 12 >= 7 ? FLATS : SHARPS)[pc] ?? "";
}

export const buildScale = (tonic: number, mode: Mode): number[] => MODES[mode].map((i) => (tonic + i) % 12);

export function diatonicChords(tonic: number, mode: Mode) {
  const scale = buildScale(tonic, mode);
  const roman = ["I", "II", "III", "IV", "V", "VI", "VII"];
  return scale.map((root, i) => {
    const tones = [root, scale[(i + 2) % 7] ?? 0, scale[(i + 4) % 7] ?? 0];
    const third = ((tones[1] ?? 0) - root + 12) % 12;
    const fifth = ((tones[2] ?? 0) - root + 12) % 12;
    const suffix = fifth === 6 ? "°" : fifth === 8 ? "+" : third === 3 ? "m" : "";
    const numeral = third === 3 ? (roman[i] ?? "").toLowerCase() : (roman[i] ?? "");
    return { name: noteName(root, tonic, mode) + suffix, numeral: numeral + (suffix === "m" ? "" : suffix), tones };
  });
}

export function fretboard(tuning: readonly number[], scale: number[], maxFret: number) {
  return tuning.map((open) =>
    Array.from({ length: maxFret + 1 }, (_, fret) => {
      const pc = (open + fret) % 12;
      return { fret, pc, degree: scale.indexOf(pc) };
    }),
  );
}

export function pentatonic(scale: number[]): number[] {
  const minor = ((scale[2] ?? 0) - (scale[0] ?? 0) + 12) % 12 === 3;
  return minor ? [0, 2, 3, 4, 6] : [0, 1, 2, 4, 5];
}
