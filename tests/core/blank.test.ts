import { expect, it } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { PPQ } from "../../src/core/model/score";

it("cria uma partitura em branco com 8 compassos de 4/4 e 90 BPM", () => {
  const score = createBlankScore();
  expect(score.measures).toHaveLength(8);
  expect(score.tempos).toEqual([{ tick: 0, bpm: 90 }]);
  expect(score.tracks).toHaveLength(1);
  expect(score.tracks[0]!.notes).toHaveLength(0);
  expect(score.tracks[0]!.tuning.name).toBe("Padrão");
  expect(score.tracks[0]!.capo).toBe(0);
  // cada compasso de 4/4 = 4 semínimas = 4 * PPQ ticks
  expect(score.measures[0]!.duration).toBe(4 * PPQ);
  expect(score.measures[0]!.timeSignature).toEqual([4, 4]);
  expect(score.measures[0]!.start).toBe(0);
  expect(score.measures[7]!.start).toBe(7 * 4 * PPQ);
  expect(score.sections).toHaveLength(0);
});

it("permite personalizar compassos, compasso e BPM", () => {
  const score = createBlankScore({ measures: 4, timeSignature: [3, 4], bpm: 120 });
  expect(score.measures).toHaveLength(4);
  expect(score.tempos).toEqual([{ tick: 0, bpm: 120 }]);
  expect(score.measures[0]!.duration).toBe(3 * PPQ);
  expect(score.measures[0]!.timeSignature).toEqual([3, 4]);
  expect(score.tracks[0]!.tuning.name).toBe("Padrão");
});
