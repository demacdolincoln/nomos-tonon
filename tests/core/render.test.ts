import { describe, expect, it } from "vitest";
import { locateNote, type NoteHit } from "../../src/services/render/locate";
import {
  activeIdsAt, bpmForPlaybackSpeed, clampPlaybackBpm, measureAtTick, MAX_PLAYBACK_BPM, MIN_PLAYBACK_BPM,
  playbackSpeedForBpm, voiceIsAudible,
} from "../../src/services/render/playback";
import { measuresOf, selectionKey, selectionSpans, toggleSelection, type SelectionItem } from "../../src/services/render/selection";
import type { Measure, Note } from "../../src/core/model/score";

const measures: Measure[] = [0, 1920, 3840].map((start) => ({ start, duration: 1920, timeSignature: [4, 4] }));
const note = (id: string, start: number, pitch: number, extra: Partial<Note> = {}): Note =>
  ({ id, start, duration: 960, pitch, voice: 1, ...extra });
const hit = (extra: Partial<NoteHit>): NoteHit =>
  ({ measure: 1, offset: 0, barDuration: 3840, pitch: 64, ...extra });

describe("locateNote", () => {
  it("converte o tick do alphaTab (960 por semínima) para o tick do modelo", () => {
    const notes = [note("a", 1920, 64), note("b", 2880, 62)];
    expect(locateNote(notes, measures, hit({ offset: 0 }))).toBe("a");
    expect(locateNote(notes, measures, hit({ offset: 1920, pitch: 62 }))).toBe("b");
  });

  it("desempata notas do mesmo acorde pela corda e casa", () => {
    const notes = [note("a", 1920, 64, { string: 1, fret: 0 }), note("b", 1920, 64, { string: 6, fret: 12 })];
    expect(locateNote(notes, measures, hit({ string: 6, fret: 12 }))).toBe("b");
    expect(locateNote(notes, measures, hit({ string: 1, fret: 0 }))).toBe("a");
  });

  it("casa só pela altura quando o clique vem da pauta sem corda/casa", () => {
    const notes = [note("a", 1920, 64, { string: 1, fret: 0 })];
    expect(locateNote(notes, measures, hit({}))).toBe("a");
    expect(locateNote(notes, measures, hit({ pitch: 65 }))).toBeNull();
    expect(locateNote(notes, measures, hit({ measure: 9 }))).toBeNull();
  });
});

describe("selectionSpans", () => {
  const bars = measures.map((m) => ({ start: m.start * 2, duration: m.duration * 2 }));

  it("junta compassos vizinhos e mantém lacunas separadas", () => {
    expect(selectionSpans([2, 0, 1], bars)).toEqual([{ startTick: 0, endTick: 11520 }]);
    expect(selectionSpans([0, 2], bars)).toEqual([
      { startTick: 0, endTick: 3840 },
      { startTick: 7680, endTick: 11520 },
    ]);
  });

  it("ignora índices inválidos e repetidos", () => {
    expect(selectionSpans([], bars)).toEqual([]);
    expect(selectionSpans([1, 1, -1, 99], bars)).toEqual([{ startTick: 3840, endTick: 7680 }]);
  });
});

describe("elementos de seleção", () => {
  const noteA: SelectionItem = { kind: "note", measure: 1, staff: 0, voice: 0, beat: 2, note: 0 };
  const noteB: SelectionItem = { kind: "note", measure: 1, staff: 1, voice: 1, beat: 2, note: 0 };
  const beat: SelectionItem = { kind: "beat", measure: 2, staff: 0, voice: 0, beat: 1 };
  const measure: SelectionItem = { kind: "measure", measure: 1, staff: 0 };

  it("alterna elementos individuais sem duplicar", () => {
    expect(toggleSelection([], noteA)).toEqual([noteA]);
    expect(toggleSelection([noteA], noteB)).toEqual([noteA, noteB]);
    expect(toggleSelection([noteA, noteB], noteA)).toEqual([noteB]);
    expect(selectionKey(noteA)).not.toBe(selectionKey(noteB));
  });

  it("deriva os compassos afetados sem repetir", () => {
    expect(measuresOf([noteA, beat, measure, noteB])).toEqual([1, 2]);
    expect(measuresOf([])).toEqual([]);
  });
});

describe("realce da reprodução", () => {
  const bars = [{ start: 0, duration: 3840 }, { start: 3840, duration: 3840 }];
  const beats = [
    { id: 1, start: 0, duration: 960 },
    { id: 2, start: 960, duration: 960 },
    { id: 3, start: 0, duration: 1920 },
    { id: 4, start: 3840, duration: 960 },
    { id: 5, start: 3840, duration: 0 },
  ];

  it("encontra o compasso pelo tick, com fim exclusivo", () => {
    expect(measureAtTick(bars, 0)).toBe(0);
    expect(measureAtTick(bars, 3839)).toBe(0);
    expect(measureAtTick(bars, 3840)).toBe(1);
    expect(measureAtTick(bars, 7679)).toBe(1);
    expect(measureAtTick(bars, -1)).toBeNull();
    expect(measureAtTick(bars, 7680)).toBeNull();
  });

  it("converte BPM contínuo em fator de velocidade do alphaTab e vice-versa", () => {
    expect(playbackSpeedForBpm(120, 60)).toBe(0.5);
    expect(playbackSpeedForBpm(120, 180)).toBe(1.5);
    expect(bpmForPlaybackSpeed(120, 0.75)).toBe(90);
    expect(bpmForPlaybackSpeed(120, 1.5)).toBe(180);
  });

  it("limita o BPM de reprodução à faixa configurada e trata valores inválidos", () => {
    expect(clampPlaybackBpm(5)).toBe(MIN_PLAYBACK_BPM);
    expect(clampPlaybackBpm(999)).toBe(MAX_PLAYBACK_BPM);
    expect(clampPlaybackBpm(Number.NaN)).toBe(90);
    expect(playbackSpeedForBpm(0, 180)).toBe(2);
    expect(bpmForPlaybackSpeed(-10, Number.NaN)).toBe(90);
  });

  it("limita a reprodução à voz escolhida (1, 2 ou ambas)", () => {
    expect(voiceIsAudible("both", 0)).toBe(true);
    expect(voiceIsAudible("both", 1)).toBe(true);
    expect(voiceIsAudible("1", 0)).toBe(true);
    expect(voiceIsAudible("1", 1)).toBe(false);
    expect(voiceIsAudible("2", 0)).toBe(false);
    expect(voiceIsAudible("2", 1)).toBe(true);
  });

  it("devolve as batidas ativas de todas as vozes, sem durações vazias", () => {
    expect(activeIdsAt(beats, 0)).toEqual([1, 3]);
    expect(activeIdsAt(beats, 960)).toEqual([2, 3]);
    expect(activeIdsAt(beats, 1920)).toEqual([]);
    expect(activeIdsAt(beats, 3840)).toEqual([4]);
    expect(activeIdsAt(beats, 7680)).toEqual([]);
  });
});
