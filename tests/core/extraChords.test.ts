import { expect, it } from "vitest";
import { borrowedChords, secondaryDominantChords } from "../../src/core/theory/harmony";

it("dominantes secundários trazem as quatro notas e o alvo", () => {
  const [toDm] = secondaryDominantChords(0, "ionian");
  expect(toDm).toEqual({ name: "A7", tones: [9, 1, 4, 7], target: 1 });
});
it("empréstimos trazem as notas", () => {
  expect(borrowedChords(0, "ionian")[0]).toMatchObject({ name: "Fm", tones: [5, 8, 0] });
});
