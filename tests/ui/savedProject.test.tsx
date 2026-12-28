// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import type { Note } from "../../src/core/model/score";
import { defaultTuning, resolveTuning } from "../../src/core/tuning";
import { projects, type Project } from "../../src/services/storage";
import { DEFAULT_PREFERENCES, loadPreferences, updatePreferences, type Preferences } from "../../src/state/preferencesStore";
import type { Loaded } from "../../src/ui/score/Composer";
import { fromProject, toProject } from "../../src/ui/score/savedProject";
import { useSavedProject } from "../../src/ui/score/useSavedProject";

vi.mock("../../src/state/preferencesStore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/state/preferencesStore")>();
  return {
    ...actual,
    loadPreferences: vi.fn(),
    updatePreferences: vi.fn(() => Promise.resolve(actual.DEFAULT_PREFERENCES)),
  };
});

const note = (id: string, string: number, fret: number): Note => ({
  id, start: 0, duration: 480, pitch: 60, voice: 1, string, fret,
  positionSource: "manual",
});

function loaded(): Loaded {
  const score = createBlankScore();
  score.tracks[0]!.notes = [note("n1", 2, 5)];
  return {
    name: "estudo.mid",
    result: { ok: true, score, warnings: [] },
    octave: "uma abaixo",
    tuning: { name: "Minha", strings: [38, 45, 50, 55, 57, 62] },
    capo: 2,
    edits: { n1: { string: 3, fret: 7 } },
    track: 0,
    added: [note("novo", 4, 2)],
    removed: ["antigo"],
    lineBreaksAfter: [2, 5],
  };
}

const saved = (overrides: Partial<Project> = {}): Project => ({
  ...toProject(loaded()),
  ...overrides,
});

describe("mapeamento de projeto salvo (item 2.8)", () => {
  it("leva todas as edições e o ViewState do projeto para o formato persistido", () => {
    const file = loaded();
    const project = toProject(file);
    expect(project).toMatchObject({
      name: "estudo.mid",
      octave: "uma abaixo",
      tuning: "Minha",
      tuningStrings: [38, 45, 50, 55, 57, 62],
      capo: 2,
      edits: { n1: { string: 3, fret: 7 } },
      track: 0,
      removed: ["antigo"],
      lineBreaksAfter: [2, 5],
    });
    expect(project.added).toHaveLength(1);
    expect(project.score).toBe(file.result.ok ? file.result.score : null);
  });

  it("restaura o projeto com edições, afinação e quebras de linha coerentes", () => {
    const restored = fromProject(saved());
    expect(restored.result.ok).toBe(true);
    expect(restored.name).toBe("estudo.mid");
    expect(restored.octave).toBe("uma abaixo");
    expect(restored.tuning).toEqual({ name: "Minha", strings: [38, 45, 50, 55, 57, 62] });
    expect(restored.capo).toBe(2);
    expect(restored.edits).toEqual({ n1: { string: 3, fret: 7 } });
    expect(restored.added?.map((n) => n.id)).toEqual(["novo"]);
    expect(restored.removed).toEqual(["antigo"]);
    expect(restored.lineBreaksAfter).toEqual([2, 5]);
    expect(restored.result.ok && restored.result.score.tracks[0]!.notes[0]!.id).toBe("n1");
  });

  it("normaliza valores antigos e não compartilha os arrays persistidos", () => {
    const source = saved({ capo: -4 });
    const restored = fromProject({ ...source, tuning: "Inexistente", tuningStrings: undefined });
    expect(restored.tuning).toEqual(defaultTuning());
    expect(restored.capo).toBe(0);
    restored.edits.n1!.string = 6;
    restored.lineBreaksAfter?.push(9);
    expect(source.edits.n1!.string).toBe(3);
    expect(source.lineBreaksAfter).toEqual([2, 5]);
    expect(resolveTuning("Drop D").name).toBe("Drop D");
  });
});

describe("useSavedProject (item 2.8)", () => {
  const setFile = vi.fn();
  const prefs = (patch: Partial<Preferences> = {}): Preferences => ({ ...DEFAULT_PREFERENCES, ...patch });
  let load: ReturnType<typeof vi.spyOn>;
  let save: ReturnType<typeof vi.spyOn>;
  let clear: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(loadPreferences).mockResolvedValue(prefs());
    vi.mocked(updatePreferences).mockResolvedValue(prefs());
    load = vi.spyOn(projects, "load").mockResolvedValue(null);
    save = vi.spyOn(projects, "save").mockResolvedValue();
    clear = vi.spyOn(projects, "clear").mockResolvedValue();
  });

  it("não restaura cópia antiga quando salvar no navegador está desligado", async () => {
    vi.mocked(loadPreferences).mockResolvedValue(prefs({ savingEnabled: false }));
    load.mockResolvedValue(saved());
    const { result } = renderHook(() => useSavedProject(null, setFile));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.enabled).toBe(false);
    expect(load).not.toHaveBeenCalled();
    expect(setFile).not.toHaveBeenCalled();
  });

  it("restaura projeto, afinação e capo quando salvar está ligado", async () => {
    vi.mocked(loadPreferences).mockResolvedValue(prefs({ savingEnabled: true }));
    load.mockResolvedValue(saved());
    const { result } = renderHook(() => useSavedProject(null, setFile));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(setFile).toHaveBeenCalledTimes(1);
    const restored = setFile.mock.calls[0]![0] as Loaded;
    expect(restored.name).toBe("estudo.mid");
    expect(restored.edits).toEqual({ n1: { string: 3, fret: 7 } });
    expect(restored.lineBreaksAfter).toEqual([2, 5]);
    expect(result.current.enabled).toBe(true);
    expect(restored.tuning.strings).toEqual([38, 45, 50, 55, 57, 62]);
    expect(restored.capo).toBe(2);
    // As preferências globais continuam sendo as do usuário; o projeto restaurado traz as suas.
    expect(result.current.capo).toBe(0);
    expect(result.current.tuning).toEqual(defaultTuning());
  });

  it("grava as edições e o ViewState com o mapeamento explícito e apaga ao desligar", async () => {
    const file = { ...loaded(), result: { ok: true as const, score: createBlankScore(), warnings: [] } };
    vi.mocked(loadPreferences).mockResolvedValue(prefs({ savingEnabled: true }));
    const { result } = renderHook(() => useSavedProject(file, setFile));
    await waitFor(() => expect(result.current.ready).toBe(true));
    await waitFor(() => expect(save).toHaveBeenCalledWith(toProject(file)));
    await act(async () => { result.current.toggle(false); });
    expect(updatePreferences).toHaveBeenCalledWith({ savingEnabled: false });
    expect(clear).toHaveBeenCalled();
    expect(result.current.enabled).toBe(false);
  });
});
