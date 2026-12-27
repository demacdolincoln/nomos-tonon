import { describe, expect, it } from "vitest";
import { importer, NotationElement, Settings } from "@coderline/alphatab";
import { exportMusicXml } from "../../src/core/formats/musicxml";
import { configureNotation } from "../../src/services/render/notation";
import { PPQ, type Score } from "../../src/core/model/score";

const blank = (measures: number): Score => ({
  measures: Array.from({ length: measures }, (_, i) => ({ start: i * 4 * PPQ, duration: 4 * PPQ, timeSignature: [4, 4] as [number, number] })),
  tracks: [{ name: "Violão", tuning: { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] }, capo: 0, notes: [] }],
  tempos: [{ tick: 0, bpm: 90 }],
  sections: [{ startMeasure: 0, endMeasure: 1, text: "Verso" }],
} as unknown as Score);

describe("notação do alphaTab (item 7.7)", () => {
  it("esconde o marcador de seção nativo, porque o rótulo é desenhado pela sobreposição", () => {
    const settings = new Settings();
    expect(settings.notation.isNotationElementVisible(NotationElement.EffectMarker)).toBe(true);
    configureNotation(settings);
    expect(settings.notation.isNotationElementVisible(NotationElement.EffectMarker)).toBe(false);
  });

  it("não esconde outras marcações (andamento, cifras)", () => {
    const settings = new Settings();
    configureNotation(settings);
    expect(settings.notation.isNotationElementVisible(NotationElement.EffectTempo)).toBe(true);
    expect(settings.notation.isNotationElementVisible(NotationElement.EffectChordNames)).toBe(true);
  });

  it("não altera o MusicXML: a marca de ensaio continua exportada e o alphaTab a lê como seção", () => {
    const xml = exportMusicXml(blank(2));
    expect(xml).toContain("<rehearsal>Verso</rehearsal>");
    const settings = new Settings();
    configureNotation(settings);
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), settings);
    expect(score.masterBars[0]!.section?.marker).toBe("Verso");
    expect(score.masterBars[1]!.section).toBeFalsy();
  });
});
