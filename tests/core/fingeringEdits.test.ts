import { describe, expect, it } from "vitest";
import { adaptPosition, keepManualFrets, reconcileEdits, type Position } from "../../src/core/fingering/edits";
import { suggestFingering } from "../../src/core/fingering/suggest";
import type { Note, Tuning } from "../../src/core/model/score";

const STD: Tuning = { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] };
const DROP_D: Tuning = { name: "Drop D", strings: [38, 45, 50, 55, 59, 64] };
const note = (id: string, pitch: number, start = 0): Note => ({ id, start, duration: 480, pitch, voice: 1 });
const positions = (notes: Note[]) => notes.map((n) => [n.string, n.fret]);

describe("reconcileEdits", () => {
  it("mantém posição manual válida ao trocar a afinação e preserva as alturas", () => {
    const notes = [note("e4", 64)];
    const edits: Record<string, Position> = { e4: { string: 2, fret: 5 } };

    const result = reconcileEdits(notes, edits, DROP_D);

    expect(result).toEqual({ edits: { e4: { string: 2, fret: 5 } }, incompatible: [] });
    expect(notes[0]!.pitch).toBe(64);
  });

  it("recalcula pelo custo a posição manual incompatível, sem alterar a altura", () => {
    const notes = [note("e2", 40)];
    const edits: Record<string, Position> = { e2: { string: 6, fret: 0 } };

    const result = reconcileEdits(notes, edits, DROP_D);
    expect(result).toEqual({ edits: {}, incompatible: ["e2"] });
    expect(notes[0]!.pitch).toBe(40);

    // A posição manual incompatível não passa para o algoritmo; a sugestão recalcule pela afinação.
    const fixed = suggestFingering(notes, DROP_D, 0);
    expect(positions(fixed)).toEqual([[6, 2]]);
    expect(fixed[0]!.pitch).toBe(40);
  });

  it("descarta posição manual fora do braço e posição manual de nota removida", () => {
    const notes = [note("c4", 60)];
    const result = reconcileEdits(notes, {
      c4: { string: 2, fret: 20 },
      ghost: { string: 1, fret: 0 },
    }, STD);

    expect(result).toEqual({ edits: {}, incompatible: ["c4"] });
  });

  it("trata posições manuais conflitantes no mesmo acorde como incompatíveis", () => {
    const notes = [note("a", 64), note("b", 64)];
    const result = reconcileEdits(notes, {
      a: { string: 2, fret: 5 },
      b: { string: 2, fret: 5 },
    }, STD);

    expect(result.edits).toEqual({});
    expect(result.incompatible).toEqual(["a", "b"]);
  });

  it("marca posições manuais incompatíveis quando a oitava muda", () => {
    const higher = [note("c4", 60 + 12)];
    const result = reconcileEdits(higher, { c4: { string: 2, fret: 1 } }, STD);

    expect(result).toEqual({ edits: {}, incompatible: ["c4"] });
  });
});

describe("keepManualFrets", () => {
  it("mantém as casas manuais e calcula a nova altura na afinação", () => {
    const notes = [note("e2", 40)];
    const result = keepManualFrets(notes, { e2: { string: 6, fret: 0 } }, DROP_D);

    expect(result.edits).toEqual({ e2: { string: 6, fret: 0 } });
    expect(result.pitches).toEqual({ e2: 38 });
    expect(result.incompatible).toEqual([]);
  });

  it("não mantém casa se a corda não existe na nova afinação", () => {
    const notes = [note("e2", 40)];
    const result = keepManualFrets(notes, { e2: { string: 6, fret: 0 } }, { name: "5 cordas", strings: [45, 50, 55, 59, 64] });

    expect(result).toEqual({ edits: {}, pitches: {}, incompatible: ["e2"] });
  });
});

describe("adaptPosition", () => {
  it("mantém a posição que ainda soa a altura", () => {
    expect(adaptPosition({ string: 2, fret: 5 }, 64, STD)).toEqual({ string: 2, fret: 5 });
  });

  it("ajusta a casa na mesma corda quando a altura muda", () => {
    expect(adaptPosition({ string: 2, fret: 5 }, 76, STD)).toEqual({ string: 2, fret: 17 });
    expect(adaptPosition({ string: 6, fret: 0 }, 40, DROP_D)).toEqual({ string: 6, fret: 2 });
  });

  it("considera o capo", () => {
    expect(adaptPosition({ string: 2, fret: 5 }, 64, STD, 2)).toEqual({ string: 2, fret: 3 });
  });

  it("devolve null quando a altura não existe na corda", () => {
    expect(adaptPosition({ string: 2, fret: 5 }, 52, STD)).toBeNull();
    expect(adaptPosition({ string: 1, fret: 8 }, 84, STD)).toBeNull();
    expect(adaptPosition({ string: 2, fret: 0 }, 59, STD, 5)).toBeNull();
  });
});
