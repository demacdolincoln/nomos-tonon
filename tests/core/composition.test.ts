import { describe, expect, it } from "vitest";
import {
  analyzeMeasure,
  detectedKeySuggestions,
  keySuggestions,
  measureDifficulty,
  nextChordSuggestions,
  noteScaleInfo,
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

describe("detecção de tom como sugestão (item 10.2)", () => {
  it("com notas propõe o tom detectado primeiro, depois relativo e vizinhos", () => {
    const notes = [60, 62, 64, 65, 67, 69, 71].map((pitch, i) => note(`n${i}`, pitch));
    const snapshot = notes.map((n) => ({ ...n }));
    expect(detectedKeySuggestions(notes, 2, "dorian")).toEqual([
      { tonic: 0, mode: "ionian", reason: "tom detectado" },
      { tonic: 9, mode: "aeolian", reason: "relativo menor" },
      { tonic: 7, mode: "ionian", reason: "vizinho (dominante)" },
      { tonic: 5, mode: "ionian", reason: "vizinho (subdominante)" },
    ]);
    expect(notes).toEqual(snapshot);
  });

  it("detecta menor natural sem alterar o tom declarado", () => {
    const notes = [
      [69, 72, 76],
      [62, 65, 69],
      [64, 67, 71],
      [69, 72, 76],
    ].flatMap((chord, i) => chord.map((pitch, j) => note(`n${i}-${j}`, pitch, i * 480)));
    expect(detectedKeySuggestions(notes, 0, "ionian")[0]).toEqual({
      tonic: 9,
      mode: "aeolian",
      reason: "tom detectado",
    });
  });

  it("sem notas ou com duração zero mantém o tom atual primeiro", () => {
    expect(detectedKeySuggestions([], 2, "dorian")).toEqual(keySuggestions(2, "dorian"));
    expect(detectedKeySuggestions([{ ...note("z", 60), duration: 0 }], 0, "ionian")).toEqual(
      keySuggestions(0, "ionian"),
    );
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
    const result = analyzeMeasure([], 0, "ionian");
    expect(result.chordIndex).toBeNull();
    expect(result.suggestions).toEqual([]);
  });

  it("expõe as sugestões ordenadas com pontuação, família, numeral e razão", () => {
    const result = analyzeMeasure(
      [note("a", 60), note("b", 64), note("c", 67), note("d", 70)],
      0,
      "ionian",
      { start: 0, duration: 480 },
    );
    expect(result.chordIndex).toBe(0);
    expect(result.suggestions).toHaveLength(3);
    expect(result.suggestions[0]).toMatchObject({
      name: "C", numeral: "I", family: "diatonic", score: 0.625, coverage: 0.75,
      reason: "diatônico · cobre 75%",
    });
    expect(result.suggestions[1]).toMatchObject({ name: "Cmaj7", family: "seventh" });
  });

  it("usa o intervalo do compasso para ignorar notas fora dele", () => {
    const result = analyzeMeasure(
      [{ ...note("fora", 60, -960), duration: 480 }],
      0,
      "ionian",
      { start: 0, duration: 1920 },
    );
    expect(result.suggestions).toEqual([]);
    expect(result.chordIndex).toBeNull();
  });
});

describe("próximos acordes (item 7.11 / ADR-011)", () => {
  it("sugere resolução, relativos e empréstimos com pontuação e razão", () => {
    const suggestions = nextChordSuggestions(0, "ionian", 4); // a partir de G
    expect(suggestions[0]).toMatchObject({ name: "C", reason: "resolução", score: 1, function: "T" });
    expect(suggestions.filter((s) => s.reason === "empréstimo modal")).toHaveLength(3);
    for (const s of suggestions) {
      expect(s.tones).toHaveLength(3);
      expect(s.reason.length).toBeGreaterThan(0);
      expect(s.score).toBeGreaterThan(0);
    }
  });

  it("não repete o acorde de origem entre as sugestões", () => {
    for (let i = 0; i < 7; i++) {
      const suggestions = nextChordSuggestions(0, "ionian", i);
      expect(suggestions).toHaveLength(6);
      expect(suggestions.filter((s) => s.reason !== "empréstimo modal")).toHaveLength(3);
      expect(suggestions.every((s) => s.tones.length === 3)).toBe(true);
      expect(suggestions.every((s, j) => j === 0 || s.score <= suggestions[j - 1]!.score)).toBe(true);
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

describe("nota selecionada e dificuldade do compasso (item 7.12)", () => {
  it("dá nome com oitava e avisa qual nota o tom usa fora da escala", () => {
    expect(noteScaleInfo(64, 4, "aeolian")).toEqual({ name: "E 4", inScale: true });
    expect(noteScaleInfo(65, 4, "aeolian")).toEqual({ name: "F 4", inScale: false, scaleUses: "F♯" });
    expect(noteScaleInfo(70, 5, "ionian")).toEqual({ name: "B♭ 4", inScale: true });
    expect(noteScaleInfo(71, 5, "ionian")).toEqual({ name: "B 4", inScale: false, scaleUses: "B♭" });
  });

  it("mede span, saltos de mão e trocas de corda", () => {
    const low: Note[] = [
      { id: "a", start: 0, duration: 480, pitch: 48, voice: 1, string: 5, fret: 3 },
      { id: "b", start: 0, duration: 480, pitch: 55, voice: 1, string: 4, fret: 5 },
    ];
    expect(measureDifficulty(low)).toEqual({ span: 2, jumps: 0, stringChanges: 0, level: "Baixa" });
    const moving: Note[] = [
      ...low,
      { id: "c", start: 480, duration: 480, pitch: 57, voice: 1, string: 4, fret: 7 },
      { id: "d", start: 480, duration: 480, pitch: 64, voice: 1, string: 2, fret: 5 },
    ];
    const result = measureDifficulty(moving);
    expect(result.span).toBe(2);
    expect(result.jumps).toBe(2);
    expect(result.stringChanges).toBe(1);
    expect(result.level).toBe("Baixa");
  });

  it("classifica compassos difíceis e ignora notas sem posição", () => {
    const hard: Note[] = [
      { id: "a", start: 0, duration: 480, pitch: 48, voice: 1, string: 5, fret: 2 },
      { id: "b", start: 0, duration: 480, pitch: 55, voice: 1, string: 4, fret: 6 },
      { id: "c", start: 480, duration: 480, pitch: 60, voice: 1, string: 1, fret: 3 },
      { id: "d", start: 480, duration: 480, pitch: 62, voice: 1 },
    ];
    const result = measureDifficulty(hard);
    expect(result.span).toBe(4);
    expect(result.jumps).toBe(1);
    expect(result.stringChanges).toBe(1);
    expect(result.level).toBe("Média");
    expect(measureDifficulty([{ id: "x", start: 0, duration: 480, pitch: 60, voice: 1 }]))
      .toEqual({ span: 0, jumps: 0, stringChanges: 0, level: "Baixa" });
  });
});
