import type { Note } from "./score";

/** Identificador único para uma nova nota. */
export function newNoteId(notes: readonly Note[]): string {
  const stamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  const existing = new Set(notes.map((n) => n.id));
  let id = `n${stamp}-${random}`;
  while (existing.has(id)) id = `n${stamp}-${Math.floor(Math.random() * 1000)}`;
  return id;
}

export interface NoteEdit {
  start: number;
  duration: number;
  pitch: number;
  voice: 1 | 2;
  string?: number;
  fret?: number;
}

/** Acrescenta uma nota (marcada como entrada manual) sem mutar o arranjo original. */
export function addNote(notes: readonly Note[], edit: NoteEdit): Note[] {
  const id = newNoteId(notes);
  return [
    ...notes,
    { id, ...edit, positionSource: "manual" as const },
  ];
}

/** Remove a nota com o id informado, sem mutar o arranjo original. */
export function removeNote(notes: readonly Note[], id: string): Note[] {
  return notes.filter((n) => n.id !== id);
}

/** Edita campos de uma nota existente, sem mutar o arranjo original. */
export function editNote(
  notes: readonly Note[],
  id: string,
  patch: Partial<Omit<Note, "id">>,
): Note[] {
  return notes.map((n) => (n.id === id ? { ...n, ...patch } : n));
}

/** Desloca a oitava (semitons) das notas cujos ids estão na lista. */
export function shiftOctave(notes: readonly Note[], ids: readonly string[], semitones: number): Note[] {
  const idSet = new Set(ids);
  return notes.map((n) => (idSet.has(n.id) ? { ...n, pitch: n.pitch + semitones } : n));
}

/** Acha uma nota que começa exatamente num tick dentro de um compasso. */
export function findNoteAt(
  notes: readonly Note[],
  measureStart: number,
  _measureDuration: number,
  tickOffset: number,
): Note | undefined {
  return notes.find((n) => n.start === measureStart + tickOffset);
}
