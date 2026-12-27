import { describe, expect, it } from "vitest";
import { createProjectStore, type Backend, type Project } from "../../src/services/storage/projects";

function memory(): Backend {
  let value: unknown;
  return { get: async () => value, set: async (v) => { value = structuredClone(v); }, clear: async () => { value = undefined; } };
}
const project: Project = {
  name: "a.mid", octave: "uma abaixo", tuning: "Padrão", edits: { "0-1": { string: 2, fret: 5 } },
  score: { measures: [], tempos: [], tracks: [], sections: [], annotations: [] },
};

describe("projeto salvo", () => {
  it("devolve o que foi salvo, com as escolhas de digitação", async () => {
    const store = createProjectStore(memory());
    await store.save(project);
    expect(await store.load()).toEqual(project);
  });
  it("apaga a cópia", async () => {
    const store = createProjectStore(memory());
    await store.save(project);
    await store.clear();
    expect(await store.load()).toBeNull();
  });
  it("ignora dados de formato desconhecido", async () => {
    const backend = memory();
    await backend.set({ version: 99 });
    expect(await createProjectStore(backend).load()).toBeNull();
  });
});
