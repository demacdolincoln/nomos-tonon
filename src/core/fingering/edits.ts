import type { Note, Tuning } from "../model/score";
import { MAX_FRET } from "./suggest";

export type Position = { string: number; fret: number };

/** Altura que a posição soa na afinação e capo dados, ou `undefined` se impossível. */
export function positionPitch(position: Position, tuning: Tuning, capo = 0): number | undefined {
  if (!Number.isInteger(position.string) || !Number.isInteger(position.fret) || capo < 0) return undefined;
  const open = tuning.strings[tuning.strings.length - position.string];
  if (open === undefined || position.fret < 0 || position.fret > MAX_FRET - capo) return undefined;
  return open + capo + position.fret;
}

/**
 * Leva uma posição manual para uma nota de outra altura: a própria posição se ainda soa a nota;
 * senão a casa que a soa na mesma corda; senão `null` (a nota volta a ser sugerida pelo custo).
 */
export function adaptPosition(position: Position, pitch: number, tuning: Tuning, capo = 0): Position | null {
  if (positionPitch(position, tuning, capo) === pitch) return position;
  const open = tuning.strings[tuning.strings.length - position.string];
  if (open === undefined) return null;
  const candidate = { string: position.string, fret: pitch - open - capo };
  return positionPitch(candidate, tuning, capo) === pitch ? candidate : null;
}

type Kept = { id: string; position: Position; note: Note };

function validPositions(
  notes: readonly Note[],
  edits: Readonly<Record<string, Position>>,
  tuning: Tuning,
  capo: number,
  requirePitch: boolean,
): { kept: Kept[]; incompatible: string[] } {
  const byId = new Map(notes.map((note) => [note.id, note]));
  const kept: Kept[] = [];
  const incompatible: string[] = [];
  for (const [id, position] of Object.entries(edits)) {
    const note = byId.get(id);
    if (!note) continue;
    const pitch = positionPitch(position, tuning, capo);
    if (pitch === undefined || (requirePitch && pitch !== note.pitch)) {
      incompatible.push(id);
      continue;
    }
    kept.push({ id, position, note });
  }
  const groups = new Map<number, Map<number, Kept[]>>();
  for (const item of kept) {
    const strings = groups.get(item.note.start) ?? new Map<number, Kept[]>();
    strings.set(item.position.string, [...(strings.get(item.position.string) ?? []), item]);
    groups.set(item.note.start, strings);
  }
  const conflicts = new Set<string>();
  for (const strings of groups.values()) {
    for (const items of strings.values()) {
      if (items.length < 2) continue;
      for (const item of items) {
        conflicts.add(item.id);
        incompatible.push(item.id);
      }
    }
  }
  return { kept: kept.filter((item) => !conflicts.has(item.id)), incompatible };
}

/**
 * Mantém só as posições manuais compatíveis com as alturas atuais.
 * As incompatíveis saem de `edits` e voltam a ser sugeridas pelo custo.
 */
export function reconcileEdits(
  notes: readonly Note[],
  edits: Readonly<Record<string, Position>>,
  tuning: Tuning,
  capo = 0,
): { edits: Record<string, Position>; incompatible: string[] } {
  const { kept, incompatible } = validPositions(notes, edits, tuning, capo, true);
  const result: Record<string, Position> = {};
  for (const item of kept) result[item.id] = item.position;
  return { edits: result, incompatible };
}

/**
 * Mantém as casas manuais mesmo quando a nova afinação muda a altura que elas soam.
 * Devolve as novas alturas para quem chama aplicar às notas da partitura.
 */
export function keepManualFrets(
  notes: readonly Note[],
  edits: Readonly<Record<string, Position>>,
  tuning: Tuning,
  capo = 0,
): { edits: Record<string, Position>; pitches: Record<string, number>; incompatible: string[] } {
  const { kept, incompatible } = validPositions(notes, edits, tuning, capo, false);
  const result: Record<string, Position> = {};
  const pitches: Record<string, number> = {};
  for (const item of kept) {
    result[item.id] = item.position;
    pitches[item.id] = positionPitch(item.position, tuning, capo)!;
  }
  return { edits: result, pitches, incompatible };
}
