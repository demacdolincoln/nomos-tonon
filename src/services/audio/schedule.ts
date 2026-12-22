export interface NoteEvent { midi: number; tick: number; duration: number }

export const PPQ = 480;
export const ticksToSeconds = (ticks: number, bpm: number): number => (ticks / PPQ) * (60 / bpm);

/** Empilha classes de altura em ordem ascendente a partir da primeira (MIDI 48 = C3). */
function ascending(pcs: number[]): number[] {
  let previous = 47;
  return pcs.map((pc) => {
    previous += ((pc - previous % 12 + 11) % 12) + 1;
    return previous;
  });
}

export const scaleEvents = (scale: number[]): NoteEvent[] =>
  ascending([...scale, scale[0] ?? 0]).map((midi, i) => ({ midi, tick: i * 240, duration: 480 }));

/** Leve arpejo, como num dedilhado. */
export const chordEvents = (tones: number[]): NoteEvent[] =>
  ascending(tones).map((midi, i) => ({ midi, tick: i * 30, duration: 1440 }));
