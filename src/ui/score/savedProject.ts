import { clampCapo, resolveTuning, tuningToStrings } from "../../core/tuning";
import type { Project } from "../../services/storage";
import type { Loaded } from "./Composer";

/** Converte o estado carregado na interface no registro persistido (item 2.8). */
export function toProject(file: Loaded): Project {
  if (!file.result.ok) throw new Error("Não é possível salvar um arquivo com erro de importação.");
  const project: Project = {
    name: file.name,
    score: file.result.score,
    octave: file.octave,
    tuning: file.tuning.name,
    tuningStrings: tuningToStrings(file.tuning),
    capo: file.capo,
    edits: { ...file.edits },
  };
  if (file.track !== undefined) project.track = file.track;
  if (file.added !== undefined) project.added = file.added.map((n) => ({ ...n }));
  if (file.removed !== undefined) project.removed = [...file.removed];
  if (file.lineBreaksAfter !== undefined) project.lineBreaksAfter = [...file.lineBreaksAfter];
  return project;
}

/** Restaura o estado da interface a partir do registro persistido, normalizando campos antigos. */
export function fromProject(project: Project): Loaded {
  const edits: Loaded["edits"] = {};
  for (const [id, spot] of Object.entries(project.edits ?? {})) edits[id] = { ...spot };
  const loaded: Loaded = {
    name: project.name,
    result: { ok: true, score: project.score, warnings: [] },
    octave: project.octave,
    tuning: resolveTuning(project.tuning, project.tuningStrings),
    capo: clampCapo(project.capo ?? 0),
    edits,
  };
  if (project.track !== undefined) loaded.track = project.track;
  if (project.added !== undefined) loaded.added = project.added.map((n) => ({ ...n }));
  if (project.removed !== undefined) loaded.removed = [...project.removed];
  if (project.lineBreaksAfter !== undefined) loaded.lineBreaksAfter = [...project.lineBreaksAfter];
  return loaded;
}
