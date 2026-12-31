import type { Mode } from "../theory/theory";

export const PPQ = 480;
export type Tick = number;
export type MidiPitch = number;

export interface KeyHint {
  fifths: number;
  minor: boolean;
  /** Modo grego quando conhecido (escolha do usuário ou arquivo); ausente = jônio/eólio por `minor`. */
  mode?: Mode;
}

export interface Tuning { name: string; strings: number[] } // MIDI, da corda 6 à 1

export interface Note {
  id: string;
  start: Tick;
  duration: Tick; // pode atravessar a barra de compasso
  pitch: MidiPitch; // altura que soa
  voice: 1 | 2;
  string?: number; // 1 (aguda) a 6
  fret?: number;
  positionSource?: "suggested" | "imported" | "manual";
}
export interface Track { name: string; tuning: Tuning; capo: number; notes: Note[] }
export interface Measure { start: Tick; duration: Tick; timeSignature: [number, number] }
export interface SectionLabel { startMeasure: number; endMeasure: number; text: string }
export interface Annotation { measure: number; tick: number; text: string }
export interface Score {
  measures: Measure[];
  tempos: { tick: Tick; bpm: number }[];
  keyHint?: KeyHint; // o que o arquivo declara ou o tom/modo escolhido; não é verdade
  tracks: Track[];
  sections: SectionLabel[];
  annotations: Annotation[];
}
