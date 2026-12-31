import { describe, expect, it } from "vitest";
import { bestShift, suggestFingering } from "../../src/core/fingering/suggest";
import { addNote } from "../../src/core/model/edits";

const STD = { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] };
const notes = (...list: [number, number][]) =>
  list.map(([start, pitch], i) => ({ id: String(i), start, duration: 480, pitch, voice: 1 as const }));
const positions = (r: ReturnType<typeof suggestFingering>) => r.map((n) => [n.string, n.fret]);

describe("suggestFingering", () => {
  it("prefere casas baixas e cordas soltas", () => {
    expect(positions(suggestFingering(notes([0, 64], [480, 65], [960, 67]), STD, 0))).toEqual([[1, 0], [1, 1], [1, 3]]);
  });
  it("usa cordas distintas num acorde", () => {
    expect(positions(suggestFingering(notes([0, 48], [0, 52], [0, 55]), STD, 0))).toEqual([[5, 3], [4, 2], [3, 0]]);
  });
  it("respeita afinação e capo, e a altura sempre confere", () => {
    const dropD = { name: "Drop D", strings: [38, 45, 50, 55, 59, 64] };
    expect(positions(suggestFingering(notes([0, 38]), dropD, 0))).toEqual([[6, 0]]);
    for (const n of suggestFingering(notes([0, 60], [480, 72]), STD, 2)) {
      expect((STD.strings[6 - n.string!] ?? 0) + 2 + n.fret!).toBe(n.pitch);
    }
  });
  it("deixa sem posição o que não cabe no violão", () => {
    expect(positions(suggestFingering(notes([0, 30], [480, 90]), STD, 0))).toEqual([[undefined, undefined], [undefined, undefined]]);
  });
});

it("mantém a posição escolhida à mão e recalcula o resto em volta", () => {
  const list = notes([0, 64], [480, 65]);
  const locked = [{ ...list[0]!, string: 2, fret: 5, positionSource: "manual" as const }, list[1]!];
  const result = suggestFingering(locked, STD, 0);
  expect(positions(result)).toEqual([[2, 5], [2, 6]]);
  expect(result.map((n) => n.positionSource)).toEqual(["manual", "suggested"]);
});

it("escolhe a oitava com menos notas fora do violão, preferindo a original", () => {
  expect(bestShift([40, 64, 83])).toBe(0);
  expect(bestShift([58, 72, 84])).toBe(-12);
  expect(bestShift([28, 30, 50])).toBe(12);
});

it("evita a corda em que o baixo ainda soa", () => {
  const list = [{ id: "bass", start: 0, duration: 1920, pitch: 45, voice: 2 as const }, ...notes([480, 48])];
  const [bass, melody] = suggestFingering(list, STD, 0);
  expect(bass?.string).toBe(5);
  expect(melody?.string).toBe(6);
});

it("nota nova sem posição recebe posição sugerida (dívida 14.4)", () => {
  // addNote sem corda/casa não pode marcar positionSource manual, ou suggestFingering a ignora
  const list = addNote([], { start: 0, duration: 480, pitch: 60, voice: 1 });
  const [result] = suggestFingering(list, STD, 0);
  expect(result?.string).toBeDefined();
  expect(result?.fret).toBeDefined();
  expect(result?.positionSource).toBe("suggested");
  expect((STD.strings[6 - result!.string!] ?? 0) + result!.fret!).toBe(60);
});
