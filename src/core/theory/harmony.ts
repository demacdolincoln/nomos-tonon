import { buildScale, diatonicChords, MODES, type Mode } from "./theory";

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

/** Ordem de tons maiores por sustenidos (0-7) e por bemóis (0-7). */
const SHARP_TONICS = [0, 7, 2, 9, 4, 11, 6, 1]; // C G D A E B F# C#
const FLAT_TONICS = [0, 5, 10, 3, 8, 1, 6, 11]; // C F Bb Eb Ab Db Gb Cb
/** Ordem de tons menores por sustenidos (0-7) e por bemóis (0-7). */
const SHARP_MINOR_TONICS = [9, 4, 11, 6, 1, 8, 3, 10]; // A E B F# C# G# D# A#
const FLAT_MINOR_TONICS = [2, 7, 0, 5, 10, 3, 8]; // D G C F Bb Eb Ab

/** Deriva a tônica MIDI (pc) a partir de um keyHint (fifths, minor). */
export function keyHintToTonic(fifths: number, minor: boolean): number {
  const idx = Math.abs(fifths);
  if (minor) {
    if (fifths >= 0) return SHARP_MINOR_TONICS[idx] ?? 0;
    return FLAT_MINOR_TONICS[idx] ?? 0;
  }
  if (fifths >= 0) return SHARP_TONICS[idx] ?? 0;
  return FLAT_TONICS[idx] ?? 0;
}

/** Devolve as classes de altura da escala declarada por um keyHint. */
export function scaleFromKeyHint(fifths: number, minor: boolean): number[] {
  const tonic = keyHintToTonic(fifths, minor);
  const mode: Mode = minor ? "aeolian" : "ionian";
  return buildScale(tonic, mode);
}
