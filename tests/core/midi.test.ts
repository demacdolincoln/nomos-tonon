import { describe, expect, it } from "vitest";
import { importMidi } from "../../src/core/formats/midi";
import { assertValidScore } from "../helpers/assertValidScore";
import { midi, off, on } from "../helpers/midi";

function load(data: Uint8Array) {
  const result = importMidi(data);
  if (!result.ok) throw new Error(result.error.code);
  assertValidScore(result.score);
  return result;
}

describe("importMidi", () => {
  it("converte para PPQ 480 e lê andamento, compasso e armadura", () => {
    const { score, warnings } = load(midi([[
      [0, 255, 81, 3, 0x0b, 0x2b, 0x1a], [0, 255, 88, 4, 3, 2, 24, 8], [0, 255, 89, 2, 0xfe, 1],
      on(0, 60), off(96, 60), [0, 0x90, 62, 90], [96, 62, 0],
    ]]));
    expect(score.tempos).toEqual([{ tick: 0, bpm: 82 }]);
    expect(score.measures[0]).toMatchObject({ timeSignature: [3, 4], duration: 1440 });
    expect(score.keyHint).toEqual({ fifths: -2, minor: true });
    expect(score.tracks[0]?.notes.map((n) => [n.pitch, n.start, n.duration, n.voice])).toEqual([[60, 0, 480, 1], [62, 480, 480, 1]]);
    expect(score.tracks[0]?.notes[0]?.string).toBeUndefined();
    expect(warnings).toEqual([]);
  });
  const voicesOf = (track: number[][]) => load(midi([track])).score.tracks[0]!.notes.map((n) => [n.pitch, n.voice]);
  it("separa o baixo sustentado (voz 2) da melodia (voz 1)", () => {
    expect(voicesOf([on(0, 48), on(0, 64), off(96, 64), on(0, 67), off(96, 67), off(0, 48)])).toEqual([[48, 2], [64, 1], [67, 1]]);
    expect(voicesOf([on(0, 48), on(96, 64), off(96, 48), off(0, 64), on(0, 50), off(96, 50)])).toEqual([[48, 2], [64, 1], [50, 1]]);
    expect(voicesOf([on(0, 60), on(0, 64), off(96, 60), off(0, 64)])).toEqual([[60, 1], [64, 1]]);
  });
  it("descarta a faixa sem durações quando há outra válida", () => {
    const { score, warnings } = load(midi([[on(0, 60), off(0, 60), on(96, 62), off(0, 62)], [on(0, 60), off(96, 60), on(0, 62), off(96, 62)]]));
    expect(score.tracks).toHaveLength(1);
    expect(score.tracks[0]?.notes.map((n) => n.duration)).toEqual([480, 480]);
    expect(warnings.map((w) => w.code)).toEqual(["track_without_durations"]);
  });
  it("estima as durações se nenhuma faixa as tiver", () => {
    const { score, warnings } = load(midi([[on(0, 60), off(0, 60), on(96, 62), off(0, 62)]]));
    expect(score.tracks[0]?.notes.map((n) => n.duration)).toEqual([480, 480]);
    expect(warnings.map((w) => w.code)).toEqual(["durations_estimated"]);
  });
  it("avisa sobre percussão e nota sem fim", () => {
    const { warnings, score } = load(midi([[on(0, 36, 9), off(96, 36, 9), on(0, 60)]]));
    expect(warnings.map((w) => w.code)).toEqual(["percussion_ignored", "note_without_end"]);
    expect(score.tracks[0]?.notes).toHaveLength(1);
  });
  it.each([
    ["not_midi", Uint8Array.from([1, 2, 3])],
    ["unsupported_format", midi([[on(0, 60), off(1, 60)]], { format: 2 })],
    ["unsupported_timing", midi([[on(0, 60), off(1, 60)]], { division: 0xe728 })],
    ["no_notes", midi([[]])],
    ["truncated", midi([[on(0, 60), off(96, 60)]]).slice(0, 25)],
  ])("devolve ImportError %s", (code, data) => {
    expect(importMidi(data)).toMatchObject({ ok: false, error: { code } });
  });
});
