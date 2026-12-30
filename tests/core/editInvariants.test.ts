import { describe, expect, it } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { addNote, editNote, removeNote, shiftOctave } from "../../src/core/model/edits";
import { PPQ, type Note, type Score } from "../../src/core/model/score";
import { validateScore } from "../../src/core/model/validate";

/** Gerador pseudoaleatório determinístico (mulberry32): a falha precisa ser reprodutível. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(rand: () => number, items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;

/** Aplica uma operação de edição aleatória às notas, como a interface faz. */
function randomOperation(score: Score, notes: Note[], rand: () => number): Note[] {
  const measure = pick(rand, score.measures);
  const existing = notes.map((n) => n.id);
  switch (pick(rand, ["add", "add", "add", "remove", "up", "down", "duration", "pitch"] as const)) {
    case "add": {
      const start = measure.start + pick(rand, [0, PPQ / 2, PPQ, 2 * PPQ]);
      return addNote(notes, { start, duration: pick(rand, [PPQ / 2, PPQ]), pitch: pick(rand, [0, 40, 60, 64, 120, 127]), voice: pick(rand, [1, 2] as const) });
    }
    case "remove":
      return existing.length ? removeNote(notes, pick(rand, existing)) : notes;
    case "up":
      return existing.length ? shiftOctave(notes, [pick(rand, existing)], 12) : notes;
    case "down":
      return existing.length ? shiftOctave(notes, [pick(rand, existing)], -12) : notes;
    case "duration":
      return existing.length ? editNote(notes, pick(rand, existing), { duration: pick(rand, [0, -1, PPQ / 2, PPQ, 100.5]) }) : notes;
    default:
      return existing.length ? editNote(notes, pick(rand, existing), { pitch: pick(rand, [-5, 60.5, 61, 130, 62]) }) : notes;
  }
}

describe("edição: a partitura segue válida depois de cada operação (propriedade)", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])("sequência aleatória com semente %i", (seed) => {
    const rand = random(seed);
    const score = createBlankScore();
    let notes: Note[] = [];

    for (let step = 0; step < 300; step++) {
      notes = randomOperation(score, notes, rand);
      score.tracks[0]!.notes = notes;
      const violations = validateScore(score);
      expect(violations, `semente ${seed}, passo ${step}`).toEqual([]);
    }
    expect(notes.length).toBeGreaterThan(0);
  });
});
