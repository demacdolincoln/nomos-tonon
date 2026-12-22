import { describe, expect, it } from "vitest";
import { arrange, bassNotes } from "../../src/core/model/arrange";
import type { Note } from "../../src/core/model/score";

const note = (id: string, start: number, duration: number, pitch: number, voice: 1 | 2 = 1): Note => ({ id, start, duration, pitch, voice });
const measure = { start: 1920, duration: 1920, timeSignature: [4, 4] as [number, number] };

describe("baixos", () => {
  it("cria o baixo no tempo pedido, sem passar do compasso", () => {
    expect(bassNotes([measure], 45, 2, 4)).toEqual([note("b2880", 2880, 960, 45, 2)]);
  });
  it("substitui o baixo que soava ali e preserva a melodia", () => {
    const base = [note("m", 0, 480, 64), note("old", 0, 1920, 40, 2)];
    const result = arrange(base, [note("b960", 960, 960, 45, 2)], []);
    expect(result.map((n) => [n.id, n.duration])).toEqual([["m", 480], ["old", 960], ["b960", 960]]);
  });
  it("remove as notas marcadas", () => {
    expect(arrange([note("a", 0, 480, 64), note("b", 0, 480, 40, 2)], [], ["b"]).map((n) => n.id)).toEqual(["a"]);
  });
});
