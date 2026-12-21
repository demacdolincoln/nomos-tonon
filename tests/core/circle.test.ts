import { expect, it } from "vitest";
import { fifthsIndex, majorAt, minorAt } from "../../src/core/theory/circle";

it("posiciona tons no círculo de quintas", () => {
  expect([fifthsIndex(4, false), fifthsIndex(4, true), fifthsIndex(0, false), fifthsIndex(9, true)]).toEqual([4, 1, 0, 0]);
  expect([majorAt(1), minorAt(0), minorAt(1)]).toEqual([7, 9, 4]);
});
