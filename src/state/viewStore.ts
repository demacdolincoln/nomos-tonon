/**
 * ViewState global de visualização — fundo da partitura.
 *
 * As quebras de linha são por projeto: ficam em `Project.lineBreaksAfter` (ADR-010).
 * O fundo é uma preferência de visualização persistida em IndexedDB, nunca exportada.
 */
import { get, put } from "../services/storage/db";

export type ScoreBackground = "light" | "paper" | "dark" | null;

export interface ViewState {
  scoreBackground: ScoreBackground;
}

export const DEFAULT_VIEW_STATE: ViewState = { scoreBackground: null };

export const VIEW_STATE_KEY = "viewState";

const STORE = "viewState";
const ITEM_KEY = "atual";

/** Valida o valor lido do IndexedDB, descartando campos inválidos ou de outro tipo. */
export function normalizeViewState(raw: unknown): ViewState {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bg = v.scoreBackground;
  return {
    scoreBackground: bg === "light" || bg === "paper" || bg === "dark" ? bg : null,
  };
}

/** Lê o ViewState persistido, já normalizado. */
export async function loadViewState(): Promise<ViewState> {
  return normalizeViewState(await get<unknown>(STORE, ITEM_KEY));
}

/** Atualiza apenas os campos informados, preservando o restante do que está gravado. */
export async function updateViewState(patch: Partial<ViewState>): Promise<ViewState> {
  const current = await loadViewState();
  const next = normalizeViewState({ ...current, ...patch });
  await put(STORE, ITEM_KEY, next);
  return next;
}
