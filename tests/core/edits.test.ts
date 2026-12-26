import { expect, it } from "vitest";
import type { Note } from "../../src/core/model/score";
import { PPQ } from "../../src/core/model/score";
import {
  addNote,
  removeNote,
  editNote,
  shiftOctave,
  findNoteAt,
} from "../../src/core/model/edits";

const base: Note[] = [
  { id: "a", start: 0, duration: 480, pitch: 60, voice: 1 },
  { id: "b", start: 480, duration: 240, pitch: 62, voice: 1 },
  { id: "c", start: 480, duration: 240, pitch: 64, voice: 2 },
];

it("adiciona uma nota com id gerado", () => {
  const next = addNote(base, { start: 960, duration: 480, pitch: 67, voice: 1 });
  expect(next).toHaveLength(4);
  const added = next[3]!;
  expect(added.start).toBe(960);
  expect(added.duration).toBe(480);
  expect(added.pitch).toBe(67);
  expect(added.voice).toBe(1);
  expect(typeof added.id).toBe("string");
  expect(added.id).not.toBe("a");
  expect(added.positionSource).toBe("manual");
  // original não é mutado
  expect(base).toHaveLength(3);
});

it("adiciona nota com corda e casa", () => {
  const next = addNote(base, { start: 0, duration: 480, pitch: 60, voice: 1, string: 3, fret: 5 });
  const added = next.find((n) => n.id !== "a" && n.id !== "b" && n.id !== "c")!;
  expect(added.string).toBe(3);
  expect(added.fret).toBe(5);
});

it("remove uma nota por id sem mutar o original", () => {
  const next = removeNote(base, "b");
  expect(next).toHaveLength(2);
  expect(next.map((n) => n.id)).toEqual(["a", "c"]);
  expect(base).toHaveLength(3);
});

it("edita campos de uma nota", () => {
  const next = editNote(base, "b", { pitch: 69, duration: 960 });
  const b = next.find((n) => n.id === "b")!;
  expect(b.pitch).toBe(69);
  expect(b.duration).toBe(960);
  expect(b.start).toBe(480);
  const a = next.find((n) => n.id === "a")!;
  expect(a.pitch).toBe(60);
});

it("sobe e desce a oitava de notas específicas", () => {
  const up = shiftOctave(base, ["a", "c"], 12);
  expect(up.find((n) => n.id === "a")!.pitch).toBe(72);
  expect(up.find((n) => n.id === "c")!.pitch).toBe(76);
  expect(up.find((n) => n.id === "b")!.pitch).toBe(62);

  const down = shiftOctave(base, ["a"], -12);
  expect(down.find((n) => n.id === "a")!.pitch).toBe(48);
});

it("deslocar oitava não muta o original", () => {
  shiftOctave(base, ["a"], 12);
  expect(base.find((n) => n.id === "a")!.pitch).toBe(60);
});

it("acha a nota em um tick dentro de um compasso", () => {
  expect(findNoteAt(base, 0, 4 * PPQ, 0)?.id).toBe("a");
  expect(findNoteAt(base, 0, 4 * PPQ, 480)?.id).toBe("b");
  expect(findNoteAt(base, 0, 4 * PPQ, 960)).toBeUndefined();
  expect(findNoteAt(base, 480, 4 * PPQ, 0)?.id).toBe("b");
});
