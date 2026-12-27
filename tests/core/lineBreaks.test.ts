import { describe, expect, it } from "vitest";
import { alphaTabBreakIndexes, sanitizeLineBreaks, toggleLineBreak } from "../../src/services/render/lineBreaks";
import { singleMeasure, type SelectionItem } from "../../src/services/render/selection";
import { exportMusicXml } from "../../src/core/formats/musicxml";
import { createBlankScore } from "../../src/core/model/blank";
import { createProjectStore, type Backend, type Project } from "../../src/services/storage/projects";

describe("quebras de linha (somente visualização)", () => {
  it("descarta índices inválidos, repetidos e o último compasso, em ordem", () => {
    expect(sanitizeLineBreaks([3, 1, 1, -1, 2.5, 7, 9], 8)).toEqual([1, 3]);
    expect(sanitizeLineBreaks([0], 1)).toEqual([]);
  });
  it("alterna a quebra após um compasso", () => {
    expect(toggleLineBreak([1], 3, 8)).toEqual([1, 3]);
    expect(toggleLineBreak([1, 3], 1, 8)).toEqual([3]);
    expect(toggleLineBreak([], 7, 8)).toEqual([]);
  });
  it("converte para o índice do compasso que abre a nova linha no alphaTab", () => {
    expect(alphaTabBreakIndexes([1, 3], 8)).toEqual([2, 4]);
  });
});

describe("alvo do Ctrl+Enter", () => {
  const measure = (m: number): SelectionItem => ({ kind: "measure", measure: m, staff: 0 });
  const note = (m: number): SelectionItem => ({ kind: "note", measure: m, staff: 0, voice: 0, beat: 0, note: 0 });
  it("só age com exatamente um compasso envolvido", () => {
    expect(singleMeasure([])).toBeNull();
    expect(singleMeasure([measure(2), measure(4)])).toBeNull();
    expect(singleMeasure([measure(2)])).toBe(2);
    expect(singleMeasure([measure(2), note(2)])).toBe(2);
  });
});

describe("exportação ignora o estado de visualização", () => {
  it("não emite quebra de sistema nem de página", () => {
    const xml = exportMusicXml(createBlankScore(), "t");
    expect(xml).not.toMatch(/new-system|new-page|<print/);
  });
});

describe("quebras por projeto", () => {
  const memory = (): Backend => {
    let value: unknown;
    return { get: async () => value, set: async (v) => { value = structuredClone(v); }, clear: async () => { value = undefined; } };
  };
  it("são salvas e restauradas junto com o projeto", async () => {
    const project: Project = { name: "a", octave: "original", tuning: "Padrão", edits: {}, lineBreaksAfter: [1, 3], score: createBlankScore() };
    const store = createProjectStore(memory());
    await store.save(project);
    expect((await store.load())?.lineBreaksAfter).toEqual([1, 3]);
  });
});
