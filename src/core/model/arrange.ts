import { PPQ, type Measure, type Note } from "./score";

/** Um baixo (voz 2) por compasso, a partir do tempo `beat` (0 = primeiro). */
export function bassNotes(measures: Measure[], pitch: number, beat: number, beats: number): Note[] {
  return measures.flatMap((m) => {
    const unit = (PPQ * 4) / m.timeSignature[1];
    const start = m.start + beat * unit;
    const end = Math.min(m.start + m.duration, start + beats * unit);
    return end > start ? [{ id: `b${start}`, start, duration: end - start, pitch, voice: 2 as const }] : [];
  });
}

/** Aplica remoções e baixos acrescentados; um baixo novo cala o que soava na voz 2. */
export function arrange(notes: Note[], added: Note[], removed: string[]): Note[] {
  const kept = notes.filter((n) => !removed.includes(n.id)).flatMap((n) => {
    if (n.voice !== 2) return [n];
    if (added.some((a) => n.start >= a.start && n.start < a.start + a.duration)) return [];
    const cut = added.find((a) => a.start > n.start && a.start < n.start + n.duration);
    return [cut ? { ...n, duration: cut.start - n.start } : n];
  });
  return [...kept, ...added];
}
