import type { KeyHint } from "../model/score";
import { buildScale, diatonicChords, MODES, type Mode } from "./theory";

const MINOR_MODES: Record<Mode, boolean> = {
  ionian: false, dorian: true, phrygian: true, lydian: false,
  mixolydian: false, aeolian: true, locrian: true,
};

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

/** Monta o keyHint de um tom/modo, preservando o modo grego escolhido. */
export function keyHintFromKey(tonic: number, mode: Mode): KeyHint {
  return { fifths: keySignature(tonic, mode), minor: MINOR_MODES[mode], mode };
}

/** Deriva a tônica MIDI (pc) a partir de um keyHint (fifths, minor). */
export function keyHintToTonic(fifths: number, minor: boolean): number {
  const idx = Math.abs(fifths);
  if (minor) {
    if (fifths >= 0) return SHARP_MINOR_TONICS[idx] ?? 0;
    return FLAT_MINOR_TONICS[Math.max(0, idx - 1)] ?? 0;
  }
  if (fifths >= 0) return SHARP_TONICS[idx] ?? 0;
  return FLAT_TONICS[idx] ?? 0;
}

/** Lê tônica e modo de um keyHint; sem `mode`, cai em jônio/eólio por `minor`. */
export function keyFromHint(hint: KeyHint): { tonic: number; mode: Mode } {
  const mode: Mode = hint.mode ?? (hint.minor ? "aeolian" : "ionian");
  const degree = Object.keys(MODES).indexOf(mode);
  const parent = keyHintToTonic(hint.fifths, false);
  return { tonic: (parent + (MODES.ionian[degree] ?? 0)) % 12, mode };
}

/** Devolve as classes de altura da escala declarada por um keyHint. */
export function scaleFromKeyHint(fifths: number, minor: boolean, mode?: Mode): number[] {
  const resolved: Mode = mode ?? (minor ? "aeolian" : "ionian");
  const { tonic } = keyFromHint({ fifths, minor, ...(mode ? { mode } : {}) });
  return buildScale(tonic, resolved);
}
