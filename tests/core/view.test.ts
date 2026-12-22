import { expect, it } from "vitest";
import { signatureSteps } from "../../src/core/theory/signature";
import { compactRange } from "../../src/core/theory/positions";

it("posiciona a armadura na pauta (0 = linha de cima)", () => {
  expect(signatureSteps(2)).toEqual([0, 3]);
  expect(signatureSteps(-3)).toEqual([4, 1, 5]);
  expect(signatureSteps(0)).toEqual([]);
});
it("visão de celular inclui a pestana perto do início", () => {
  expect(compactRange([1, 3, 5])).toEqual([0, 5]);
  expect(compactRange([7, 10])).toEqual([7, 10]);
  expect(compactRange([])).toEqual([0, 4]);
});
