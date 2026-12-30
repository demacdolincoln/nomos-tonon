import { importer, Settings } from "@coderline/alphatab";
import { describe, expect, it } from "vitest";
import { exportMusicXml } from "../../src/core/formats/musicxml";
import type { Note, Score } from "../../src/core/model/score";
import { outOfTabKey, outOfTabKeys } from "../../src/services/render/outOfTab";

const STD = { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] };
const note = (id: string, start: number, pitch: number, extra: Partial<Note> = {}): Note =>
  ({ id, start, duration: 960, pitch, voice: 1, ...extra });
const score = (notes: Note[]): Score => ({
  measures: [{ start: 0, duration: 1920, timeSignature: [4, 4] }],
  tempos: [{ tick: 0, bpm: 90 }], keyHint: { fifths: 0, minor: false }, sections: [], annotations: [],
  tracks: [{ name: "Violão", capo: 0, tuning: STD, notes }],
});
const parse = (xml: string) =>
  importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), new Settings());

describe("nota fora da tablatura no modelo do alphaTab (P10)", () => {
  it("reconhece a nota sem posição técnica na tablatura e não marca a nota posicionada", () => {
    const xml = exportMusicXml(score([
      note("ok", 0, 64, { string: 1, fret: 0 }),
      note("fora", 960, 38),
    ]));
    const parsed = parse(xml);
    const keys = outOfTabKeys(parsed);
    expect(keys.size).toBe(1);

    const tab = parsed.tracks[0]!.staves.find((s) => s.isStringed && s.showTablature)!;
    const notation = parsed.tracks[0]!.staves.find((s) => s.showStandardNotation)!;
    const notesOf = (staff: typeof tab) => staff.bars.flatMap((bar) => bar.voices.flatMap((voice) =>
      voice.beats.flatMap((beat) => beat.notes.map((n) => ({
        bar: bar.masterBar.index, voice: voice.index, beat: beat.index, note: n,
      })))));
    const out = notesOf(tab).find(({ note: n }) => n.realValue === 38)!;
    const ok = notesOf(tab).find(({ note: n }) => n.realValue === 64)!;
    expect(keys.has(outOfTabKey(out.bar, out.voice, out.beat, 38))).toBe(true);
    expect(keys.has(outOfTabKey(ok.bar, ok.voice, ok.beat, 64))).toBe(false);
    // a chave também casa com a nota correspondente na pauta (para cor, anel e silêncio no MIDI)
    const onNotation = notesOf(notation).find(({ note: n }) => n.realValue === 38)!;
    expect(keys.has(outOfTabKey(onNotation.bar, onNotation.voice, onNotation.beat, 38))).toBe(true);
  });

  it("sem notas fora da tablatura não marca nada", () => {
    const xml = exportMusicXml(score([note("ok", 0, 64, { string: 1, fret: 0 })]));
    expect(outOfTabKeys(parse(xml)).size).toBe(0);
  });
});
