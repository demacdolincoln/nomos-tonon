import type { Mode } from "./theory";

export const MOODS: Record<Mode, string> = {
  ionian: "Maior natural: brilhante e estável.", dorian: "Menor com sexta maior: suave, jazzístico.",
  phrygian: "Menor com segunda menor: tenso, espanhol.", lydian: "Maior com quarta aumentada: etéreo, sonhador.",
  mixolydian: "Maior com sétima menor: blues e rock.", aeolian: "Menor natural: melancólico.",
  locrian: "Quinta diminuta: instável e sombrio.",
};
