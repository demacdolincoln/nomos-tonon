import { expect, it } from "vitest";
import { borrowedChords, functions, keySignature, keyHintToTonic, scaleFromKeyHint, secondaryDominants } from "../../src/core/theory/harmony";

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

it("converte keyHint em tônica", () => {
  expect(keyHintToTonic(0, false)).toBe(0);   // C maior
  expect(keyHintToTonic(0, true)).toBe(9);    // A menor
  expect(keyHintToTonic(1, false)).toBe(7);   // G maior
  expect(keyHintToTonic(-1, false)).toBe(5);  // F maior
  expect(keyHintToTonic(1, true)).toBe(4);    // E menor
  expect(keyHintToTonic(2, false)).toBe(2);   // D maior
});

it("escala a partir do keyHint", () => {
  expect(scaleFromKeyHint(0, false)).toEqual([0, 2, 4, 5, 7, 9, 11]); // C maior
  expect(scaleFromKeyHint(0, true)).toEqual([9, 11, 0, 2, 4, 5, 7]);  // A menor
  expect(scaleFromKeyHint(1, false)).toEqual([7, 9, 11, 0, 2, 4, 6]); // G maior
  expect(scaleFromKeyHint(-1, false)).toEqual([5, 7, 9, 10, 0, 2, 4]); // F maior
  expect(scaleFromKeyHint(1, true)).toEqual([4, 6, 7, 9, 11, 0, 2]);  // E menor
});
