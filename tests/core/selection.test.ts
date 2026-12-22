import { expect, it } from "vitest";
import { selectionEvents } from "../../src/services/audio/selection";

const measures = [0, 1920, 3840].map((start) => ({ start, duration: 1920, timeSignature: [4, 4] as [number, number] }));
const notes = [0, 1920, 3840].map((start, i) => ({ id: `${i}`, start, duration: 480, pitch: 60 + i, voice: 1 as const }));

it("toca os compassos escolhidos em sequência, sem buracos", () => {
  expect(selectionEvents(notes, measures, [2, 0]).map((e) => [e.midi, e.tick])).toEqual([[60, 0], [62, 1920]]);
});
it("sem seleção toca tudo", () => {
  expect(selectionEvents(notes, measures, []).map((e) => e.tick)).toEqual([0, 1920, 3840]);
});
