import { expect, it } from "vitest";
import { borrowedChords, functions, keySignature, secondaryDominants } from "../../src/core/theory/harmony";

it("funções só em jônio e eólio", () => {
  expect(functions("aeolian")?.join("")).toBe("TSTSDSD");
  expect(functions("dorian")).toBeNull();
});
it("dominantes secundários de Dó", () => {
  expect(secondaryDominants(0, "ionian")).toEqual(["A7→Dm", "B7→Em", "C7→F", "D7→G", "E7→Am"]);
});
it("empréstimo modal", () => {
  expect(borrowedChords(4, "aeolian").map((c) => c.name)).toEqual(["E", "A", "B"]);
  expect(borrowedChords(0, "ionian").map((c) => c.name)).toEqual(["Fm", "A♭", "B♭"]);
});
it("armadura", () => {
  expect([keySignature(4, "aeolian"), keySignature(5, "ionian"), keySignature(2, "ionian")]).toEqual([1, -1, 2]);
});
