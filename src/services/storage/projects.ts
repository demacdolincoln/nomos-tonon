import type { Note, Score } from "../../core/model/score";

export interface Project {
  name: string;
  score: Score;
  octave: "uma abaixo" | "original" | "uma acima";
  tuning: "Padrão" | "Drop D";
  track?: number;
  added?: Note[];
  removed?: string[];
  edits: Record<string, { string: number; fret: number }>;
  /** Estado de visualização do projeto (ADR-010): quebras de linha após estes compassos. Nunca exportado. */
  lineBreaksAfter?: number[];
}
export interface Backend {
  get: () => Promise<unknown>;
  set: (value: unknown) => Promise<void>;
  clear: () => Promise<void>;
}
const VERSION = 1;

export function createProjectStore(backend: Backend) {
  return {
    save: (project: Project) => backend.set({ version: VERSION, project }),
    load: async (): Promise<Project | null> => {
      const data = (await backend.get()) as { version?: number; project?: Project } | undefined;
      return data?.version === VERSION && data.project ? data.project : null;
    },
    clear: () => backend.clear(),
  };
}
