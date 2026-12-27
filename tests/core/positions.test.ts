import { describe, expect, it } from "vitest";
import { cagedWindows, notesPerString } from "../../src/core/theory/positions";
import { chordShapes } from "../../src/core/theory/shapes";
import { buildScale, STANDARD } from "../../src/core/theory/theory";

const frets = (p: [number, number][]) => [0, 1, 2, 3, 4, 5].map((s) => p.filter(([x]) => x === s).map(([, f]) => f));

describe("posições", () => {
  it("3 por corda: Dó maior, posição 1", () => {
    expect(frets(notesPerString(STANDARD, buildScale(0, "ionian"), 0, 3, 15)))
      .toEqual([[0, 1, 3], [0, 2, 3], [0, 2, 3], [0, 2, 4], [1, 3, 5], [1, 3, 5]]);
  });
  it("pentatônica de Lá menor, posição 3", () => {
    expect(frets(notesPerString(STANDARD, [9, 0, 2, 4, 7], 2, 2, 15)))
      .toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
  });
  it("janelas CAGED seguem o maior pai", () => {
    expect(cagedWindows(0, 0, 15)).toEqual([[0, 3], [12, 15]]);
    expect(cagedWindows(1, 7, 15)).toEqual([[9, 12]]);
  });
});

describe("formas", () => {
  const form = (root: number, q: string, name: string, tuning = STANDARD) =>
    chordShapes(tuning, root, q).find((s) => s.name === name)?.frets;
  it("segue os vetores, inclusive em Drop D", () => {
    expect(form(7, "", "E")).toEqual([3, 5, 5, 4, 3, 3]);
    expect(form(0, "", "A")).toEqual([-1, 3, 5, 5, 5, 3]);
    expect(form(9, "", "D")).toEqual([-1, -1, 7, 9, 10, 9]);
    expect(form(4, "", "E", [38, ...STANDARD.slice(1)])).toEqual([2, 2, 2, 1, 0, 0]);
    expect(chordShapes(STANDARD, 2, "", 2).find((s) => s.name === "A")?.frets).toEqual([-1, 3, 5, 5, 5, 3]);
  });
  it("aumentado não tem forma", () => expect(chordShapes(STANDARD, 0, "+")).toEqual([]));
});
