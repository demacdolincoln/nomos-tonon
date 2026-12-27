import { describe, expect, it } from "vitest";
import {
  analyzeMeasure,
  keySuggestions,
  nextChordSuggestions,
} from "../../src/core/theory/composition";
import { PROGRESSIONS, resolveProgression } from "../../src/core/theory/progressions";
import type { Note } from "../../src/core/model/score";

const note = (id: string, pitch: number, start = 0, voice: 1 | 2 = 1): Note => ({
  id,
  start,
  duration: 480,
  pitch,
  voice,
});

describe("sugestões de tom (item 7.11)", () => {
  it("propõe o tom atual, o relativo e os vizinhos no círculo", () => {
    expect(keySuggestions(0, "ionian")).toEqual([
      { tonic: 0, mode: "ionian", reason: "tom atual" },
      { tonic: 9, mode: "aeolian", reason: "relativo menor" },
      { tonic: 7, mode: "ionian", reason: "vizinho (dominante)" },
      { tonic: 5, mode: "ionian", reason: "vizinho (subdominante)" },
    ]);
    expect(keySuggestions(9, "aeolian")).toEqual([
      { tonic: 9, mode: "aeolian", reason: "tom atual" },
      { tonic: 0, mode: "ionian", reason: "relativo maior" },
      { tonic: 4, mode: "aeolian", reason: "vizinho (dominante)" },
      { tonic: 2, mode: "aeolian", reason: "vizinho (subdominante)" },
    ]);
  });

  it("não repete chaves equivalentes", () => {
    const keys = keySuggestions(0, "lydian");
    const unique = new Set(keys.map((k) => `${k.tonic}-${k.mode}`));
    expect(unique.size).toBe(keys.length);
  });
});

describe("análise de compasso (item 7.11)", () => {
  it("reconhece a tríade diatônica com melhor cobertura", () => {
    const result = analyzeMeasure(
      [note("a", 60), note("b", 64), note("c", 67)],
      0,
      "ionian",
    );
    expect(result.chordIndex).toBe(0); // C
  });

  it("reconhece Dm em Dó maior", () => {
    const result = analyzeMeasure(
      [note("a", 62), note("b", 65), note("c", 69), note("d", 69, 480, 2)],
      0,
      "ionian",
    );
    expect(result.chordIndex).toBe(1); // Dm
  });

  it("resume as notas por classe de altura, vozes e frequência, marcando fora da escala", () => {
    const result = analyzeMeasure(
      [note("a", 60), note("b", 60, 240), note("c", 61), note("d", 67, 480, 2)],
      0,
      "ionian",
    );
    expect(result.notes).toEqual([
      { pc: 0, count: 2, voices: [1], inScale: true },
      { pc: 1, count: 1, voices: [1], inScale: false },
      { pc: 7, count: 1, voices: [2], inScale: true },
    ]);
  });

  it("devolve chordIndex nulo sem notas", () => {
    expect(analyzeMeasure([], 0, "ionian").chordIndex).toBeNull();
  });
});

describe("próximos acordes (item 7.11)", () => {
  it("sugere resolução, relativos e empréstimo com razão", () => {
    const suggestions = nextChordSuggestions(0, "ionian", 4); // a partir de G
    expect(suggestions[0]?.name).toBe("C");
    expect(suggestions[0]?.reason).toBe("resolução");
    expect(suggestions.some((s) => s.reason === "empréstimo modal")).toBe(true);
    for (const s of suggestions) {
      expect(s.tones).toHaveLength(3);
      expect(s.reason.length).toBeGreaterThan(0);
    }
  });

  it("não repete o acorde de origem entre as sugestões", () => {
    for (let i = 0; i < 7; i++) {
      const suggestions = nextChordSuggestions(0, "ionian", i);
      expect(suggestions).toHaveLength(4);
      expect(suggestions.filter((s) => s.reason !== "empréstimo modal")).toHaveLength(3);
      expect(suggestions.every((s) => s.tones.length === 3)).toBe(true);
    }
  });
});

describe("progressões (item 7.11)", () => {
  it("resolve os graus para os acordes do campo do tom", () => {
    const p = PROGRESSIONS.find((x) => x.id === "I–V–vi–IV")!;
    expect(resolveProgression(0, "ionian", p).map((c) => c.name)).toEqual(["C", "G", "Am", "F"]);
    const q = PROGRESSIONS.find((x) => x.id === "ii–V–I")!;
    expect(resolveProgression(0, "ionian", q).map((c) => c.name)).toEqual(["Dm", "G", "C"]);
  });

  it("tem progressões únicas e graus válidos", () => {
    const ids = new Set(PROGRESSIONS.map((p) => p.id));
    expect(ids.size).toBe(PROGRESSIONS.length);
    for (const p of PROGRESSIONS) {
      expect(p.degrees.every((d) => d >= 0 && d < 7)).toBe(true);
      expect(resolveProgression(0, "aeolian", p)).toHaveLength(p.degrees.length);
    }
  });
});
