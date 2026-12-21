import { describe, expect, it } from "vitest";
import { buildScale, fretboard, noteName, STANDARD } from "../../src/core/theory/theory";
import { DEGREE_COLORS, degreeText } from "../../src/ui/shared/degreeColors";

const all = fretboard(STANDARD, buildScale(0, "ionian"), 15);
const at = (string: number, fret: number) => noteName(all[6 - string]?.[fret]?.pc ?? -1, 0, "ionian");

describe("braço na afinação padrão", () => {
  it("cordas soltas, da 6 à 1", () => {
    expect([6, 5, 4, 3, 2, 1].map((s) => at(s, 0))).toEqual(["E", "A", "D", "G", "B", "E"]);
  });
  it("posições conhecidas e uníssonos", () => {
    expect([at(6, 5), at(5, 3), at(3, 2), at(2, 1), at(1, 3), at(1, 12)]).toEqual(["A", "C", "A", "C", "G", "E"]);
    expect([at(4, 5), at(3, 4), at(2, 5)]).toEqual(["G", "B", "E"]);
  });
});

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it("o texto das notas tem contraste de pelo menos 4,5:1", () => {
  DEGREE_COLORS.forEach((bg, i) => {
    const [a, b] = [luminance(bg), luminance(degreeText(i))].sort((x, y) => y - x);
    expect(((a ?? 0) + 0.05) / ((b ?? 0) + 0.05), `grau ${i + 1}`).toBeGreaterThanOrEqual(4.5);
  });
});
