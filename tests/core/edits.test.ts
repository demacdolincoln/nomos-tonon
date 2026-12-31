import { expect, it } from "vitest";
import type { Note } from "../../src/core/model/score";
import { PPQ } from "../../src/core/model/score";
import {
  addNote,
  removeNote,
  editNote,
  shiftOctave,
  shiftPitch,
  notesInMeasures,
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
  // dívida 14.4: sem corda/casa a nota não é manual; a sugestão escolhe a posição
  expect(added.positionSource).toBeUndefined();
  expect(added.string).toBeUndefined();
  expect(added.fret).toBeUndefined();
  // original não é mutado
  expect(base).toHaveLength(3);
});

it("adiciona nota com corda e casa e marca a posição como manual", () => {
  const next = addNote(base, { start: 0, duration: 480, pitch: 60, voice: 1, string: 3, fret: 5 });
  const added = next.find((n) => n.id !== "a" && n.id !== "b" && n.id !== "c")!;
  expect(added.string).toBe(3);
  expect(added.fret).toBe(5);
  expect(added.positionSource).toBe("manual");
});

it("recusa posição incompleta (só corda ou só casa)", () => {
  expect(addNote(base, { start: 0, duration: 480, pitch: 60, voice: 1, string: 3 })).toBe(base);
  expect(addNote(base, { start: 0, duration: 480, pitch: 60, voice: 1, fret: 5 })).toBe(base);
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

it("desloca a altura em semitons e recusa sair da faixa MIDI", () => {
  const next = shiftPitch(base, ["a"], 1);
  expect(next.find((n) => n.id === "a")!.pitch).toBe(61);
  expect(next.find((n) => n.id === "b")!.pitch).toBe(62);
  expect(shiftPitch(base, ["a"], -61)).toBe(base);
});

it("seleciona os ids das notas que começam nos compassos indicados", () => {
  const measures = [
    { start: 0, duration: 1920 },
    { start: 1920, duration: 1920 },
    { start: 3840, duration: 1920 },
  ];
  const long: Note[] = [
    ...base,
    { id: "d", start: 1920, duration: 480, pitch: 67, voice: 1 },
    { id: "e", start: 3840, duration: 480, pitch: 69, voice: 1 },
  ];
  expect(notesInMeasures(long, [])).toEqual([]);
  expect(notesInMeasures(long, [measures[1]!])).toEqual(["d"]);
  expect(notesInMeasures(long, [measures[0]!, measures[2]!])).toEqual(["a", "b", "c", "e"]);
});

it("acha a nota em um tick dentro de um compasso", () => {
  expect(findNoteAt(base, 0, 4 * PPQ, 0)?.id).toBe("a");
  expect(findNoteAt(base, 0, 4 * PPQ, 480)?.id).toBe("b");
  expect(findNoteAt(base, 0, 4 * PPQ, 960)).toBeUndefined();
  expect(findNoteAt(base, 480, 4 * PPQ, 0)?.id).toBe("b");
});

// ----- invariantes (item 3): operações recusam entrada inválida e devolvem o mesmo array -----

it("recusa a nota idêntica à que já existe na mesma voz, ponto e altura", () => {
  const next = addNote(base, { start: 0, duration: 480, pitch: 60, voice: 1 });
  expect(next).toBe(base);
});

it("aceita a mesma altura em outra voz, em outro ponto ou com outra duração", () => {
  expect(addNote(base, { start: 0, duration: 480, pitch: 60, voice: 2 })).toHaveLength(4);
  expect(addNote(base, { start: 960, duration: 480, pitch: 60, voice: 1 })).toHaveLength(4);
  expect(addNote(base, { start: 0, duration: 240, pitch: 60, voice: 1 })).toHaveLength(4);
});

it.each([
  ["altura acima de 127", { start: 0, duration: 480, pitch: 128, voice: 1 as const }],
  ["altura abaixo de 0", { start: 0, duration: 480, pitch: -1, voice: 1 as const }],
  ["altura fracionária", { start: 0, duration: 480, pitch: 60.5, voice: 1 as const }],
  ["duração zero", { start: 960, duration: 0, pitch: 61, voice: 1 as const }],
  ["início negativo", { start: -1, duration: 480, pitch: 61, voice: 1 as const }],
])("addNote recusa %s", (_label, edit) => {
  expect(addNote(base, edit)).toBe(base);
});

it("shiftOctave não leva a nota para fora da faixa MIDI e devolve o mesmo array quando nada muda", () => {
  const high: Note[] = [{ id: "h", start: 0, duration: 480, pitch: 120, voice: 1 }];
  const low: Note[] = [{ id: "l", start: 0, duration: 480, pitch: 5, voice: 1 }];
  expect(shiftOctave(high, ["h"], 12)).toBe(high);
  expect(shiftOctave(low, ["l"], -12)).toBe(low);
  expect(shiftOctave(high, ["h"], -12)[0]!.pitch).toBe(108);
});

it("shiftOctave altera só as notas que continuam na faixa", () => {
  const notes: Note[] = [
    { id: "a", start: 0, duration: 480, pitch: 120, voice: 1 },
    { id: "b", start: 480, duration: 480, pitch: 60, voice: 1 },
  ];
  const next = shiftOctave(notes, ["a", "b"], 12);
  expect(next.map((n) => n.pitch)).toEqual([120, 72]);
});

it("shiftOctave não faz nada com uma lista de ids que não existem", () => {
  expect(shiftOctave(base, ["nenhum"], 12)).toBe(base);
});

it.each([
  ["altura acima de 127", { pitch: 128 }],
  ["altura fracionária", { pitch: 60.5 }],
  ["duração zero", { duration: 0 }],
  ["duração negativa", { duration: -480 }],
  ["duração fracionária", { duration: 100.5 }],
  ["início negativo", { start: -480 }],
])("editNote recusa %s", (_label, patch) => {
  expect(editNote(base, "a", patch)).toBe(base);
});

it("editNote aceita uma edição válida", () => {
  expect(editNote(base, "a", { duration: 240 })[0]!.duration).toBe(240);
});

it("editNote recusa a edição que deixaria a nota idêntica a outra", () => {
  // b (voz 1, tick 480, pitch 62) passaria a ser idêntica a uma nota existente
  const twins: Note[] = [...base, { id: "d", start: 480, duration: 240, pitch: 99, voice: 1 }];
  expect(editNote(twins, "d", { pitch: 62 })).toBe(twins);
});
