import type { Measure, Note } from "../../core/model/score";
import type { NoteEvent } from "./schedule";

export function selectionEvents(notes: Note[], measures: Measure[], selected: number[]): NoteEvent[] {
  const chosen = selected.length ? [...selected].sort((a, b) => a - b).flatMap((i) => measures[i] ?? []) : measures;
  let offset = 0;
  return chosen.flatMap((m) => {
    const events = notes.filter((n) => n.start >= m.start && n.start < m.start + m.duration)
      .map((n) => ({ midi: n.pitch, tick: offset + n.start - m.start, duration: n.duration }));
    offset += m.duration;
    return events;
  });
}
