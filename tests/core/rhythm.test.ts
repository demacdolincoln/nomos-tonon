import { describe, expect, it } from "vitest";
import { beamGroups, measureRhythm, spans } from "../../src/core/model/rhythm";
import type { Note } from "../../src/core/model/score";

const note = (start: number, duration: number): Note => ({ id: `${start}`, start, duration, pitch: 60, voice: 1 });
const shape = (notes: Note[], from = 0, to = 1920) =>
  measureRhythm(spans(notes), from, to).map((i) => `${i.rest ? "r" : "n"}${i.length}${i.tied ? "~" : ""}`);

describe("ritmo", () => {
  it("ajusta à grade, completa com pausas e usa figuras pontuadas", () => {
    expect(shape([note(0, 719), note(720, 239)])).toEqual(["n720", "n240", "r960"]);
  });
  it("marca a continuação ligada no compasso seguinte", () => {
    expect(shape([note(1440, 960)], 1920, 3840)).toEqual(["n480~", "r1440"]);
  });
  it("une colcheias do mesmo tempo, sem passar por pausa nem por outro tempo", () => {
    const items = measureRhythm(spans([note(0, 240), note(240, 240), note(480, 240), note(960, 120), note(1080, 120)]), 0, 1920);
    expect(beamGroups(items, 0, 480).map((g) => g.map((i) => i.start))).toEqual([[0, 240], [960, 1080]]);
  });
});
