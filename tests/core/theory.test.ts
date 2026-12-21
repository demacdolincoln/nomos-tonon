import { describe, expect, it } from "vitest";
import { buildScale, diatonicChords, fretboard, noteName, pentatonic, STANDARD } from "../../src/core/theory/theory";

const names = (tonic: number, mode: "ionian" | "aeolian" | "dorian") =>
  diatonicChords(tonic, mode).map((c) => c.name).join(" ");

describe("teoria", () => {
  it("monta escalas", () => {
    expect(buildScale(4, "aeolian")).toEqual([4, 6, 7, 9, 11, 0, 2]);
    expect(buildScale(2, "dorian")).toEqual([2, 4, 5, 7, 9, 11, 0]);
  });
  it("grafa acordes", () => {
    expect(names(4, "aeolian")).toBe("Em F♯° G Am Bm C D");
    expect(names(4, "dorian")).toBe("Em F♯m G A Bm C♯° D");
    expect(names(0, "ionian")).toBe("C Dm Em F G Am B°");
    expect(noteName(10, 5, "ionian")).toBe("B♭");
  });
  it("respeita a afinação", () => {
    const dropD = [38, ...STANDARD.slice(1)];
    expect(fretboard(dropD, buildScale(4, "aeolian"), 3)[0]?.[0]).toMatchObject({ fret: 0, pc: 2 });
  });
  it("escolhe a pentatônica pela terça", () => {
    expect(pentatonic(buildScale(9, "aeolian"))).toEqual([0, 2, 3, 4, 6]);
    expect(pentatonic(buildScale(0, "ionian"))).toEqual([0, 1, 2, 4, 5]);
  });
});
