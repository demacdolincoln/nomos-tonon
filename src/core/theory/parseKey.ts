import type { Mode } from "./theory";

const NOTES: Record<string, number> = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const WORDS: Record<string, Mode> = {
  "": "ionian", maior: "ionian", jonio: "ionian", m: "aeolian", menor: "aeolian", eolio: "aeolian",
  dorico: "dorian", frigio: "phrygian", lidio: "lydian", mixolidio: "mixolydian", locrio: "locrian",
};

export function parseKey(text: string): { tonic: number; mode: Mode } | null {
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const match = /^(do|re|mi|fa|sol|la|si|[a-g])\s*([#♯b♭]?)\s*(.*)$/.exec(plain);
  if (!match) return null;
  const [, note = "", accidental = "", word = ""] = match;
  const mode = WORDS[word];
  if (!mode) return null;
  const shift = !accidental ? 0 : /[#♯]/.test(accidental) ? 1 : -1;
  return { tonic: ((NOTES[note] ?? 0) + shift + 12) % 12, mode };
}
