import type { Note } from "./score";
import { isValidPitch, noteFieldProblems, noteKey } from "./validate";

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

/**
 * Acrescenta uma nota sem mutar o arranjo original. A posição manual só é marcada quando
 * corda e casa foram informadas; sem posição, a sugestão de digitação fica livre para escolher
 * a corda e a casa. Devolve o mesmo array quando a nota é inválida ou idêntica a uma existente.
 */
export function addNote(notes: readonly Note[], edit: NoteEdit): Note[] {
  if (noteFieldProblems(edit).length > 0) return notes as Note[];
  const hasString = edit.string !== undefined;
  const hasFret = edit.fret !== undefined;
  if (hasString !== hasFret) return notes as Note[];
  const id = newNoteId(notes);
  const note: Note = { id, ...edit };
  if (hasString && hasFret) note.positionSource = "manual";
  if (notes.some((n) => noteKey(n) === noteKey(note))) return notes as Note[];
  return [...notes, note];
}

/** Remove a nota com o id informado, sem mutar o arranjo original. */
export function removeNote(notes: readonly Note[], id: string): Note[] {
  return notes.filter((n) => n.id !== id);
}

/**
 * Edita campos de uma nota existente, sem mutar o arranjo original.
 * Devolve o mesmo array, sem mudança, quando a edição deixaria a nota inválida ou idêntica a outra.
 */
export function editNote(
  notes: readonly Note[],
  id: string,
  patch: Partial<Omit<Note, "id">>,
): Note[] {
  const current = notes.find((n) => n.id === id);
  if (!current) return notes as Note[];
  const edited: Note = { ...current, ...patch };
  if (noteFieldProblems(edited).length > 0) return notes as Note[];
  if (notes.some((n) => n.id !== id && noteKey(n) === noteKey(edited))) return notes as Note[];
  return notes.map((n) => (n.id === id ? edited : n));
}

/**
 * Desloca a altura em semitons das notas cujos ids estão na lista. Nota que sairia da faixa MIDI
 * ou ficaria idêntica a outra não muda; se nenhuma muda, devolve o mesmo array.
 */
export function shiftPitch(notes: readonly Note[], ids: readonly string[], semitones: number): Note[] {
  const idSet = new Set(ids);
  let result = notes as Note[];
  for (const n of notes) {
    if (!idSet.has(n.id)) continue;
    const moved: Note = { ...n, pitch: n.pitch + semitones };
    if (!isValidPitch(moved.pitch)) continue;
    if (result.some((other) => other.id !== n.id && noteKey(other) === noteKey(moved))) continue;
    result = result.map((o) => (o.id === n.id ? moved : o));
  }
  return result;
}

/** Desloca a oitava das notas indicadas (ver `shiftPitch`). */
export function shiftOctave(notes: readonly Note[], ids: readonly string[], semitones: number): Note[] {
  return shiftPitch(notes, ids, semitones);
}

/** Ids das notas cujo início cai em algum dos compassos informados, na ordem em que aparecem. */
export function notesInMeasures(
  notes: readonly Note[],
  measures: readonly { start: number; duration: number }[],
): string[] {
  const ids: string[] = [];
  for (const note of notes) {
    if (measures.some((m) => note.start >= m.start && note.start < m.start + m.duration)) ids.push(note.id);
  }
  return ids;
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
