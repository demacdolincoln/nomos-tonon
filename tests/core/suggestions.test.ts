import { describe, expect, it } from "vitest";
import type { Note } from "../../src/core/model/score";
import {
  chordSuggestions,
  detectKeys,
  nextChordSuggestions,
} from "../../src/core/theory/suggestions";

const note = (pitch: number, duration = 480, start = 0): Note => ({
  id: `n-${pitch}-${start}-${duration}`,
  start,
  duration,
  pitch,
  voice: 1,
});

const chordNotes = (pitches: number[], duration = 480): Note[] =>
  pitches.map((p) => note(p, duration));

const measure = { start: 0, duration: 1920 };

describe("detecção de tom (ADR-011, item 3.7)", () => {
  it("escala de Dó maior → Dó jônio em primeiro, com as 24 tonalidades", () => {
    const keys = detectKeys([60, 62, 64, 65, 67, 69, 71].map((p) => note(p)));
    expect(keys).toHaveLength(24);
    expect(keys[0]).toMatchObject({ tonic: 0, mode: "ionian" });
    expect(keys[0]!.score).toBeGreaterThan(keys[1]!.score);
    expect(keys[0]!.score).toBeLessThanOrEqual(1);
  });

  it("escala natural de Lá isolada é ambígua com Dó maior (mesmo conjunto de pcs)", () => {
    const keys = detectKeys([69, 71, 72, 74, 76, 77, 79].map((p) => note(p)));
    expect(keys[0]).toMatchObject({ tonic: 0, mode: "ionian" });
    expect(keys[1]).toMatchObject({ tonic: 9, mode: "aeolian" });
  });

  it("progressão Dó–Fá–Sol–Dó → Dó jônio", () => {
    const notes = [
      ...chordNotes([60, 64, 67]),
      ...chordNotes([65, 69, 72]),
      ...chordNotes([67, 71, 74]),
      ...chordNotes([60, 64, 67]),
    ];
    expect(detectKeys(notes)[0]).toMatchObject({ tonic: 0, mode: "ionian" });
  });

  it("progressão Am–Dm–Em–Am → Lá eólio", () => {
    const notes = [
      ...chordNotes([69, 72, 76]),
      ...chordNotes([62, 65, 69]),
      ...chordNotes([64, 67, 71]),
      ...chordNotes([69, 72, 76]),
    ];
    expect(detectKeys(notes)[0]).toMatchObject({ tonic: 9, mode: "aeolian" });
  });

  it("os 12 pcs com o mesmo peso pontuam zero e desempatam por tônica e modo", () => {
    const keys = detectKeys(Array.from({ length: 12 }, (_, i) => note(60 + i)));
    expect(keys).toHaveLength(24);
    expect(keys.every((k) => k.score === 0)).toBe(true);
    expect(keys[0]).toEqual({ tonic: 0, mode: "ionian", score: 0 });
    expect(keys[1]).toEqual({ tonic: 0, mode: "aeolian", score: 0 });
    expect(keys[2]).toEqual({ tonic: 1, mode: "ionian", score: 0 });
    expect(keys[3]).toEqual({ tonic: 1, mode: "aeolian", score: 0 });
  });

  it("sem notas ou duração zero devolve lista vazia", () => {
    expect(detectKeys([])).toEqual([]);
    expect(detectKeys([note(60, 0)])).toEqual([]);
  });

  it("respeita o limite e não muta a entrada", () => {
    const input = [60, 62, 64, 65, 67, 69, 71].map((p) => note(p));
    const snapshot = input.map((n) => ({ ...n }));
    const full = detectKeys(input);
    expect(detectKeys(input, 3)).toEqual(full.slice(0, 3));
    expect(detectKeys(input, 2.9)).toEqual(full.slice(0, 2));
    expect(detectKeys(input, 0)).toEqual([]);
    expect(detectKeys(input, -2)).toEqual([]);
    expect(detectKeys(input, Number.NaN)).toEqual([]);
    expect(input).toEqual(snapshot);
  });
});

describe("acordes por compasso (ADR-011, item 3.7)", () => {
  it("reconhece a tríade diatônica com cobertura total", () => {
    const result = chordSuggestions(chordNotes([60, 64, 67]), measure, 0, "ionian");
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      name: "C",
      tones: [0, 4, 7],
      numeral: "I",
      family: "diatonic",
      score: 1,
      coverage: 1,
      reason: "diatônico · cobre 100%",
    });
  });

  it("reconhece Dm em Dó maior", () => {
    const result = chordSuggestions(chordNotes([62, 65, 69]), measure, 0, "ionian");
    expect(result[0]).toMatchObject({
      name: "Dm",
      tones: [2, 5, 9],
      numeral: "ii",
      family: "diatonic",
      coverage: 1,
    });
  });

  it("reconhece tétrade diatônica (Am7) com cobertura total", () => {
    const result = chordSuggestions(chordNotes([69, 72, 76, 79]), measure, 0, "ionian");
    expect(result[0]).toMatchObject({
      name: "Am7",
      tones: [9, 0, 4, 7],
      numeral: "vi7",
      family: "seventh",
      score: 1,
      coverage: 1,
      reason: "tétrade diatônica · cobre 100%",
    });
  });

  it("desconta notas estranhas ao acorde e desempata pela ordem de geração", () => {
    const result = chordSuggestions(chordNotes([60, 64, 67, 70]), measure, 0, "ionian");
    expect(result[0]).toMatchObject({
      name: "C",
      family: "diatonic",
      coverage: 0.75,
      reason: "diatônico · cobre 75%",
    });
    expect(result[0]!.score).toBeCloseTo(0.625, 10);
    expect(result[1]).toMatchObject({ name: "Cmaj7", family: "seventh" });
    expect(result[1]!.score).toBeCloseTo(0.625, 10);
  });

  it("descarta candidatos sem cobertura (nota cromática isolada)", () => {
    expect(chordSuggestions([note(66)], measure, 0, "ionian")).toEqual([]);
  });

  it("reconhece empréstimo modal", () => {
    const result = chordSuggestions(chordNotes([68, 72, 75]), measure, 0, "ionian");
    expect(result[0]).toMatchObject({
      name: "A♭",
      numeral: "♭VI",
      family: "borrowed",
      score: 1,
      coverage: 1,
      reason: "empréstimo modal · cobre 100%",
    });
  });

  it("conta só o trecho da nota dentro do compasso", () => {
    const notes = [
      note(60, 480, 0),
      note(64, 480, 0),
      note(67, 480, 0),
      { ...note(70, 1200, -960), id: "bb" }, // -960..240: 240 dentro do compasso
      { ...note(61, 480, -480), id: "fora" }, // -480..0: nada dentro
    ];
    const result = chordSuggestions(notes, { start: 0, duration: 480 }, 0, "ionian");
    expect(result[0]!.name).toBe("C");
    expect(result[0]!.coverage).toBeCloseTo(6 / 7, 10);
    expect(result[0]!.score).toBeCloseTo(1.5 * (6 / 7) - 0.5, 10);
  });

  it("compasso sem notas devolve lista vazia", () => {
    expect(chordSuggestions([], measure, 0, "ionian")).toEqual([]);
    expect(chordSuggestions([note(60, 480, -960)], measure, 0, "ionian")).toEqual([]);
  });

  it("respeita o limite de sugestões, inclusive zero e negativo", () => {
    const notes = chordNotes([60, 64, 67]);
    expect(chordSuggestions(notes, measure, 0, "ionian", 1)).toHaveLength(1);
    expect(chordSuggestions(notes, measure, 0, "ionian", 2)).toHaveLength(2);
    expect(chordSuggestions(notes, measure, 0, "ionian", 1.9)).toHaveLength(1);
    expect(chordSuggestions(notes, measure, 0, "ionian", 0)).toEqual([]);
    expect(chordSuggestions(notes, measure, 0, "ionian", -1)).toEqual([]);
    expect(chordSuggestions(notes, measure, 0, "ionian")).toHaveLength(3);
  });

  it("nomeia as quatro qualidades de tétrade diatônicas", () => {
    const dominant = chordSuggestions(chordNotes([67, 71, 74, 77]), measure, 0, "ionian");
    expect(dominant[0]).toMatchObject({ name: "G7", numeral: "V7", family: "seventh" });
    const halfDiminished = chordSuggestions(chordNotes([71, 74, 77, 81]), measure, 0, "ionian");
    expect(halfDiminished[0]).toMatchObject({
      name: "Bm7♭5",
      numeral: "vii°7",
      family: "seventh",
    });
  });

  it("deduplica empréstimo igual a acorde diatônico (D dórico, Sol maior)", () => {
    const result = chordSuggestions(chordNotes([67, 71, 74]), measure, 2, "dorian", 10);
    const gMatches = result.filter((c) => c.name === "G");
    expect(gMatches).toHaveLength(1);
    expect(gMatches[0]!.family).toBe("diatonic");
  });

  it("não muta as notas recebidas", () => {
    const notes = chordNotes([60, 64, 67]);
    const snapshot = notes.map((n) => ({ ...n }));
    chordSuggestions(notes, measure, 0, "ionian");
    expect(notes).toEqual(snapshot);
  });
});

describe("próximos acordes (ADR-011, item 3.7)", () => {
  it("sugere três diatônicos pontuados com função e três empréstimos", () => {
    const suggestions = nextChordSuggestions(0, "ionian", 4); // a partir de G
    expect(suggestions.map((s) => s.name)).toEqual(["C", "Am", "F", "Fm", "A♭", "B♭"]);
    expect(suggestions[0]).toEqual({
      name: "C",
      tones: [0, 4, 7],
      reason: "resolução",
      score: 1,
      function: "T",
    });
    expect(suggestions[1]).toMatchObject({ name: "Am", reason: "relativo", score: 0.7, function: "T" });
    expect(suggestions[2]).toMatchObject({
      name: "F",
      reason: "subdominante",
      score: 0.5,
      function: "S",
    });
    for (const s of suggestions.slice(3)) {
      expect(s).toMatchObject({ reason: "empréstimo modal", score: 0.3, function: null });
    }
    expect(suggestions.every((s) => s.tones.length === 3)).toBe(true);
  });

  it("em Lá eólio a partir de Mi resolve em Lá menor", () => {
    const suggestions = nextChordSuggestions(9, "aeolian", 4);
    expect(suggestions[0]).toMatchObject({
      name: "Am",
      reason: "resolução",
      score: 1,
      function: "T",
    });
  });

  it("exclui o acorde atual", () => {
    const names = nextChordSuggestions(0, "ionian", 0).map((s) => s.name);
    expect(names.slice(0, 3)).toEqual(["G", "Am", "F"]);
    expect(names).not.toContain("C");
  });

  it("acorde de raiz não diatônica cai na tríade de maior interseção de tons", () => {
    // Si♭ maior em Dó maior: interseção 2 com Dm (grau 1) e B° (grau 6); desempate pelo menor grau.
    const suggestions = nextChordSuggestions(0, "ionian", { tones: [10, 2, 5] });
    expect(suggestions[0]).toMatchObject({ name: "G", reason: "dominante", score: 1 });
    expect(suggestions.map((s) => s.name)).not.toContain("B♭");
  });

  it("grau numérico fora de 0..6 devolve lista vazia sem cair no grau I", () => {
    for (const invalid of [-1, 7, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(nextChordSuggestions(0, "ionian", invalid)).toEqual([]);
    }
  });

  it("modo grego mantém razões e scores, com função nula e sem duplicar acordes", () => {
    const suggestions = nextChordSuggestions(2, "dorian", 0); // D dórico a partir de Dm
    expect(suggestions[0]).toMatchObject({
      name: "Am",
      reason: "dominante",
      score: 1,
      function: null,
    });
    expect(suggestions.every((s) => s.function === null)).toBe(true);
    const keys = suggestions.map((s) => [...s.tones].sort((a, b) => a - b).join(","));
    expect(new Set(keys).size).toBe(keys.length);
    expect(suggestions.filter((s) => s.name === "G")).toHaveLength(1);
  });
});
