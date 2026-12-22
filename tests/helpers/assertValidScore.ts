import { expect } from "vitest";
import type { Score } from "../../src/core/model/score";

export function assertValidScore(score: Score): void {
  expect(score.tracks.length).toBeGreaterThan(0);
  let next = 0;
  for (const measure of score.measures) {
    const [beats, unit] = measure.timeSignature;
    expect(measure.start).toBe(next);
    expect(measure.duration).toBe((beats * 4 * 480) / unit);
    next += measure.duration;
  }
  for (const note of score.tracks.flatMap((t) => t.notes)) {
    expect(Number.isInteger(note.pitch) && note.pitch >= 0 && note.pitch <= 127).toBe(true);
    expect(note.duration).toBeGreaterThan(0);
    expect(note.start + note.duration).toBeLessThanOrEqual(next);
  }
}
