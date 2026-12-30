import { describe, expect, it } from "vitest";
import { exportMusicXml } from "../../src/core/formats/musicxml";
import type { Note, Score } from "../../src/core/model/score";

const note = (start: number, duration: number, pitch: number, extra: Partial<Note> = {}): Note =>
  ({ id: `${start}-${pitch}`, start, duration, pitch, voice: 1, string: 1, fret: pitch - 64, ...extra });
const score = (notes: Note[], measures = 1): Score => ({
  measures: Array.from({ length: measures }, (_, i) => ({ start: i * 1920, duration: 1920, timeSignature: [4, 4] })),
  tempos: [{ tick: 0, bpm: 82 }], keyHint: { fifths: -2, minor: true }, sections: [],
  annotations: [],
  tracks: [{ name: "A & B\u0000", capo: 0, tuning: { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] }, notes }],
});
/** Soma das durações de cada voz em cada compasso e pauta. */
function voiceTotals(xml: string): number[] {
  return [...xml.matchAll(/<measure [\s\S]*?<\/measure>/g)].flatMap(([measure]) => {
    const totals: Record<string, number> = {};
    for (const [n] of measure.matchAll(/<note>[\s\S]*?<\/note>/g)) {
      if (n.includes("<chord/>")) continue;
      const voice = /<voice>(\d)/.exec(n)![1]!;
      totals[voice] = (totals[voice] ?? 0) + Number(/<duration>(\d+)/.exec(n)![1]);
    }
    return Object.values(totals);
  });
}

describe("exportMusicXml", () => {
  it("gera pauta e tablatura com compassos completos", () => {
    const xml = exportMusicXml(score([note(0, 479, 65), note(480, 480, 70)]));
    expect(voiceTotals(xml)).toEqual([1920, 1920]);
    expect(xml).toContain("<fifths>-2</fifths>");
    expect(xml).toContain("<sign>TAB</sign>");
    expect(xml).toContain("<step>B</step><alter>-1</alter><octave>4</octave>");
    expect(xml).toContain("<string>1</string><fret>1</fret>");
    expect(xml).not.toContain("<print");
  });
  it("liga a nota que atravessa a barra", () => {
    const xml = exportMusicXml(score([note(1440, 960, 64)], 2));
    expect(voiceTotals(xml)).toEqual([1920, 1920, 1920, 1920]);
    expect(xml.match(/<tie type="start"\/>/g)).toHaveLength(2);
    expect(xml.match(/<tie type="stop"\/>/g)).toHaveLength(2);
  });
  it("mantém duas vozes e acordes", () => {
    const xml = exportMusicXml(score([note(0, 1920, 52, { voice: 2 }), note(0, 960, 64), note(0, 960, 67)]));
    expect(voiceTotals(xml)).toEqual([1920, 1920, 1920, 1920]);
    expect(xml.match(/<chord\/>/g)).toHaveLength(2);
  });
  it("nota fora da tablatura (P10): pauta presente e tablatura sem posição técnica", () => {
    const out: Note = { id: "fora", start: 960, duration: 960, pitch: 38, voice: 1 };
    const xml = exportMusicXml(score([note(0, 960, 64), out]));
    const notes = [...xml.matchAll(/<note>((?:(?!<\/note>)[\s\S])*?)<\/note>/g)].map(([, body]) => body!);
    const dNotes = notes.filter((n) => n.includes("<step>D</step>") && n.includes("<octave>2</octave>"));
    // a nota continua na pauta e na tablatura (mesmo compasso, duas pautas)
    expect(dNotes).toHaveLength(2);
    const onNotation = dNotes.find((n) => n.includes("<staff>1</staff>"))!;
    const onTab = dNotes.find((n) => n.includes("<staff>2</staff>"))!;
    expect(onNotation).toBeDefined();
    expect(onTab).toBeDefined();
    expect(onTab).not.toContain("<technical>");
  });
});

it("declara violão clássico, não o instrumento do arquivo de origem", () => {
  const xml = exportMusicXml(score([note(0, 1920, 65)]));
  expect(xml).toContain("<part-name>Violão clássico</part-name>");
  expect(xml).toContain("<instrument-sound>pluck.guitar.nylon-string</instrument-sound>");
  expect(xml).toContain("<midi-program>25</midi-program>");
  expect(xml).not.toContain("A &amp; B");
});

it("exporta rótulos de seção como marcas de ensaio (P1)", () => {
  const s: Score = score([note(0, 1920, 65)], 3);
  s.sections = [
    { startMeasure: 0, endMeasure: 1, text: "Verso" },
    { startMeasure: 2, endMeasure: 2, text: "Refrão" },
  ];
  const xml = exportMusicXml(s);
  // marca de ensaio no compasso 1 (índice 0)
  expect(xml).toContain('<measure number="1">');
  expect(xml).toContain("<rehearsal>Verso</rehearsal>");
  // marca de ensaio no compasso 3 (índice 2)
  expect(xml).toContain("<rehearsal>Refrão</rehearsal>");
  // sem marca em compassos sem rótulo
  const measure3 = xml.match(/<measure number="3">[\s\S]*?<\/measure>/)![0];
  expect(measure3).toContain("<rehearsal>Refrão</rehearsal>");
  const measure2 = xml.match(/<measure number="2">[\s\S]*?<\/measure>/)![0];
  expect(measure2).not.toContain("<rehearsal>");
});
