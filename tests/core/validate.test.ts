import { describe, expect, it } from "vitest";
import { importMidi } from "../../src/core/formats/midi";
import { createBlankScore } from "../../src/core/model/blank";
import { PPQ, type Note, type Score } from "../../src/core/model/score";
import { validateScore } from "../../src/core/model/validate";
import { midi, off, on } from "../helpers/midi";

const note = (id: string, patch: Partial<Note> = {}): Note => ({ id, start: 0, duration: PPQ, pitch: 60, voice: 1, ...patch });
const withNotes = (...notes: Note[]): Score => {
  const score = createBlankScore();
  score.tracks[0]!.notes = notes;
  return score;
};
const codes = (score: Score) => validateScore(score).map((v) => v.code);

describe("validateScore (invariantes de docs/domain-model.md)", () => {
  it("uma partitura em branco é válida", () => {
    expect(validateScore(createBlankScore())).toEqual([]);
  });

  it("uma partitura importada de MIDI (com melodia, baixo e compasso diferente de 4/4) é válida", () => {
    const result = importMidi(midi([[
      [0, 255, 88, 4, 3, 2, 24, 8],
      on(0, 48), on(0, 64), off(96, 64), on(0, 67), off(96, 67), off(0, 48), on(0, 60), off(96, 60),
    ]]));
    expect(result.ok).toBe(true);
    if (result.ok) expect(validateScore(result.score)).toEqual([]);
  });

  it("exige ao menos uma trilha", () => {
    expect(codes({ ...createBlankScore(), tracks: [] })).toContain("no-tracks");
  });

  it("exige compassos contíguos, a partir do tick 0", () => {
    const score = createBlankScore();
    score.measures[1] = { ...score.measures[1]!, start: score.measures[1]!.start + PPQ };
    expect(codes(score)).toContain("measure-gap");
  });

  it("exige que a duração do compasso combine com a fórmula", () => {
    const score = createBlankScore();
    score.measures[0] = { ...score.measures[0]!, duration: 3 * PPQ };
    expect(codes(score)).toContain("measure-duration");
  });

  it.each([
    ["acima do limite MIDI", 128],
    ["abaixo do limite MIDI", -1],
    ["fracionária", 60.5],
    ["não numérica", Number.NaN],
  ])("recusa altura %s", (_label, pitch) => {
    expect(codes(withNotes(note("a", { pitch })))).toContain("pitch");
  });

  it("aceita as alturas nos limites 0 e 127", () => {
    expect(validateScore(withNotes(note("a", { pitch: 0 }), note("b", { pitch: 127, start: PPQ })))).toEqual([]);
  });

  it("exige duração positiva e início não negativo", () => {
    expect(codes(withNotes(note("a", { duration: 0 })))).toContain("duration");
    expect(codes(withNotes(note("a", { start: -1 })))).toContain("start");
  });

  it("não deixa a nota passar do fim da partitura", () => {
    const score = createBlankScore();
    const end = score.measures.at(-1)!.start + score.measures.at(-1)!.duration;
    expect(codes(withNotes(note("a", { start: end - PPQ, duration: 2 * PPQ })))).toContain("beyond-end");
  });

  it("aceita a nota que atravessa a barra de compasso", () => {
    expect(validateScore(withNotes(note("a", { start: 3 * PPQ, duration: 2 * PPQ })))).toEqual([]);
  });

  it("só aceita as vozes 1 e 2", () => {
    expect(codes(withNotes(note("a", { voice: 3 as 1 })))).toContain("voice");
  });

  it("exige ids únicos", () => {
    expect(codes(withNotes(note("a"), note("a", { start: PPQ })))).toContain("duplicate-id");
  });

  it("recusa a nota idêntica na mesma voz, ponto e altura", () => {
    expect(codes(withNotes(note("a"), note("b")))).toContain("duplicate-note");
  });

  it("aceita a mesma altura em outra voz, outro ponto ou outra duração", () => {
    const score = withNotes(note("a"), note("b", { voice: 2 }), note("c", { start: PPQ }), note("d", { duration: PPQ / 2 }));
    expect(validateScore(score)).toEqual([]);
  });

  it("exige corda e casa coerentes com a afinação e o capo da trilha", () => {
    // corda 2 (si, 59) casa 5 = mi 64
    expect(validateScore(withNotes(note("a", { pitch: 64, string: 2, fret: 5 })))).toEqual([]);
    expect(codes(withNotes(note("a", { pitch: 64, string: 2, fret: 9 })))).toContain("position");
    const withCapo = withNotes(note("a", { pitch: 66, string: 2, fret: 5 }));
    withCapo.tracks[0]!.capo = 2;
    expect(validateScore(withCapo)).toEqual([]);
  });

  it("recusa corda ou casa impossíveis", () => {
    expect(codes(withNotes(note("a", { pitch: 64, string: 9, fret: 0 })))).toContain("position");
    expect(codes(withNotes(note("a", { pitch: 64, string: 1, fret: -1 })))).toContain("position");
  });

  it("indica a nota que causou cada violação", () => {
    const [violation] = validateScore(withNotes(note("ruim", { pitch: 200 })));
    expect(violation).toMatchObject({ code: "pitch", noteId: "ruim" });
  });
});
