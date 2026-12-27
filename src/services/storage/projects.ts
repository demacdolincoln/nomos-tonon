import type { Note, Score } from "../../core/model/score";
import { del, get, put, type StoreName } from "./db";

export interface Project {
  name: string;
  score: Score;
  octave: "uma abaixo" | "original" | "uma acima";
  tuning: string;
  /** Cordas da afinação (MIDI, da 6ª à 1ª); ausente em projetos antigos. */
  tuningStrings?: number[];
  /** Capo em casas; ausente equivale a 0. */
  capo?: number;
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

const PROJECTS_STORE: StoreName = "projects";
const PROJECT_KEY = "atual";
const VERSION = 1;

export function createProjectStore(backend?: Backend) {
  const b = backend ?? {
    get: () => get<unknown>(PROJECTS_STORE, PROJECT_KEY),
    set: (value: unknown) => put(PROJECTS_STORE, PROJECT_KEY, value),
    clear: () => del(PROJECTS_STORE, PROJECT_KEY),
  };
  return {
    save: (project: Project) => b.set({ version: VERSION, project }),
    load: async (): Promise<Project | null> => {
      const data = (await b.get()) as { version?: number; project?: Project } | undefined;
      return data?.version === VERSION && data.project ? data.project : null;
    },
    clear: () => b.clear(),
  };
}

export const projects = createProjectStore();
