import { describe, expect, it } from "vitest";
import { fretboardHighlight } from "../../src/core/fingering/fretboard";
import type { Note } from "../../src/core/model/score";

const note = (id: string, extra: Partial<Note> = {}): Note =>
  ({ id, start: 0, duration: 480, pitch: 60, voice: 1, ...extra });

describe("fretboardHighlight (faixa do braço na composição)", () => {
  it("destaca as notas posicionadas e a região entre a menor e a maior casa", () => {
    const notes = [
      note("a", { string: 6, fret: 3 }),
      note("b", { string: 4, fret: 0 }),
      note("c", { string: 1, fret: 7 }),
    ];
    const result = fretboardHighlight(notes);
    expect(result?.markers.map((m) => m.note.id)).toEqual(["a", "b", "c"]);
    expect(result?.first).toBe(0);
    expect(result?.last).toBe(7);
  });

  it("ignora notas sem posição, posições inválidas e casas além do limite", () => {
    const notes = [
      note("sem-corda", { fret: 2 }),
      note("sem-casa", { string: 2 }),
      note("corda-zero", { string: 0, fret: 2 }),
      note("corda-sete", { string: 7, fret: 2 }),
      note("casa-negativa", { string: 2, fret: -1 }),
      note("casa-alem", { string: 2, fret: 20 }),
      note("valida", { string: 5, fret: 12 }),
    ];
    const result = fretboardHighlight(notes, 19);
    expect(result?.markers.map((m) => m.note.id)).toEqual(["valida"]);
    expect(result?.first).toBe(12);
    expect(result?.last).toBe(12);
  });

  it("devolve null quando não há nenhuma nota posicionada", () => {
    expect(fretboardHighlight([])).toBeNull();
    expect(fretboardHighlight([note("x", { fret: 2 })])).toBeNull();
  });
});
