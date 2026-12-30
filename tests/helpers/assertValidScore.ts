import { expect } from "vitest";
import type { Score } from "../../src/core/model/score";
import { validateScore } from "../../src/core/model/validate";

/** Falha, listando as violações, se a partitura quebra algum invariante de docs/domain-model.md. */
export function assertValidScore(score: Score): void {
  expect(validateScore(score)).toEqual([]);
}
