import { describe, expect, it } from "vitest";
import { exportMusicXml } from "../../src/core/formats/musicxml";
import type { Annotation, Score } from "../../src/core/model/score";

const score = (annotations: Annotation[] = []): Score => ({
  measures: [{ start: 0, duration: 1920, timeSignature: [4, 4] }],
  tempos: [{ tick: 0, bpm: 90 }],
  keyHint: { fifths: 0, minor: false },
  tracks: [{ name: "Violão", tuning: { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] }, capo: 0, notes: [] }],
  sections: [],
  annotations,
});

describe("Annotation (cifras)", () => {
  it("exporta cifras como texto acima da pauta no MusicXML", () => {
    const s = score([{ measure: 0, tick: 0, text: "F♯m" }, { measure: 0, tick: 960, text: "B♭" }]);
    const xml = exportMusicXml(s);
    expect(xml).toContain("F♯m");
    expect(xml).toContain("B♭");
  });

  it("não exporta cifras quando não há anotações", () => {
    const xml = exportMusicXml(score([]));
    expect(xml).not.toContain("F♯m");
    expect(xml).not.toContain("B♭");
  });
});
