import { expect, it } from "vitest";
import { chordPositions } from "../../src/core/theory/circle";
import { parseKey } from "../../src/core/theory/parseKey";

it("o triângulo liga as notas do acorde", () => {
  expect(chordPositions([9, 0, 4], false)).toEqual([3, 0, 4]); // Am: A, C, E
  expect(chordPositions([9, 0, 4], true)).toEqual([9, 0, 4]);
});
it("lê tom e modo em texto", () => {
  expect(parseKey("Ré dórico")).toEqual({ tonic: 2, mode: "dorian" });
  expect(parseKey("si♭ maior")).toEqual({ tonic: 10, mode: "ionian" });
  expect(parseKey("F#m")).toEqual({ tonic: 6, mode: "aeolian" });
  expect(parseKey("sol")).toEqual({ tonic: 7, mode: "ionian" });
  expect(parseKey("xyz")).toBeNull();
});
