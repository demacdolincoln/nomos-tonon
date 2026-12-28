import { describe, expect, it } from "vitest";
import { chordShapeEdits } from "../../src/core/fingering/alternatives";
import type { Note, Tuning } from "../../src/core/model/score";

const standard: Tuning = { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] };
const note = (id: string, pitch: number): Note => ({ id, start: 0, duration: 480, pitch, voice: 1 });

describe("alternativas de acorde (item 7.12)", () => {
  it("aplica uma forma móvel às notas do compasso com a mesma altura", () => {
    // Dó maior, forma de Lá: cordas 5..1 = 3,5,5,5,3
    const notes = [note("c3", 48), note("g3", 55), note("c4", 60), note("e4", 64), note("g4", 67), note("c5", 72)];
    expect(chordShapeEdits(notes, [-1, 3, 5, 5, 5, 3], standard, 0)).toEqual({
      c3: { string: 5, fret: 3 },
      g3: { string: 4, fret: 5 },
      c4: { string: 3, fret: 5 },
      e4: { string: 2, fret: 5 },
      g4: { string: 1, fret: 3 },
    });
  });

  it("respeita capo e afinação", () => {
    // Com capo 2, a forma de Dó (A) soa Ré: cordas 5..1 = 3,5,5,5,3 relativas ao capo.
    const notes = [note("d3", 50), note("a3", 57), note("d4", 62)];
    expect(chordShapeEdits(notes, [-1, 3, 5, 5, 5, 3], standard, 2)).toEqual({
      d3: { string: 5, fret: 3 },
      a3: { string: 4, fret: 5 },
      d4: { string: 3, fret: 5 },
    });
  });

  it("ignora notas não alcançadas pela forma", () => {
    expect(chordShapeEdits([note("a", 61)], [-1, 3, 5, 5, 5, 3], standard, 0)).toEqual({});
  });
});
