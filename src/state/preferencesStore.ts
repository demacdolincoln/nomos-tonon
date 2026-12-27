/**
 * PreferencesStore — tema, esquema de cores, afinação e opções do braço.
 * Preferências globais persistidas em IndexedDB, separadas do Score.
 */
import { get, put } from "../services/storage/db";

export type Theme = "sistema" | "claro" | "escuro";

export interface Preferences {
  theme: Theme;
  // Fundo manual da partitura (sobrescreve o tema automático)
  // "claro", "papel", "escuro" — quando null, segue o tema automático
  scoreBackground: "light" | "paper" | "dark" | null;
  // Afinação atual (nome amigável); o valor real vem do core/Tuning
  tuningName: string;
  // Cordas da afinação personalizada (MIDI, da 6ª à 1ª), quando não é predefinição
  tuningStrings?: number[];
  // Capo posiiton
  capo: number;
  // Interruptor "salvar no navegador"
  savingEnabled?: boolean;
}

export const PREFERENCES_KEY = "preferencesState";

const STORE = "preferencesState";
const ITEM_KEY = "atual";

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "sistema",
  scoreBackground: null,
  tuningName: "Padrão",
  capo: 0,
  savingEnabled: false,
};

/** Valida o valor lido do IndexedDB, descartando campos inválidos. */
export function normalizePreferences(raw: unknown): Preferences {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const theme: Theme =
    p.theme === "claro" || p.theme === "escuro" || p.theme === "sistema" ? p.theme : "sistema";
  const scoreBackground =
    p.scoreBackground === "light" || p.scoreBackground === "paper" || p.scoreBackground === "dark"
      ? p.scoreBackground
      : null;
  const tuningStrings =
    Array.isArray(p.tuningStrings) &&
    p.tuningStrings.length === 6 &&
    p.tuningStrings.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 127)
      ? [...(p.tuningStrings as number[])]
      : undefined;
  return {
    theme,
    scoreBackground,
    tuningName: typeof p.tuningName === "string" ? p.tuningName : "Padrão",
    ...(tuningStrings ? { tuningStrings } : {}),
    capo: typeof p.capo === "number" && Number.isFinite(p.capo) ? p.capo : 0,
    savingEnabled: p.savingEnabled === true,
  };
}

/** Lê as preferências persistidas, já normalizadas. */
export async function loadPreferences(): Promise<Preferences> {
  return normalizePreferences(await get<unknown>(STORE, ITEM_KEY));
}

/**
 * Atualiza apenas os campos informados, preservando o restante do que está
 * gravado. Evita que um componente (tema) sobrescreva escolhas de outro
 * (salvar no navegador, afinação, capo) por estar com uma cópia antiga.
 */
export async function updatePreferences(patch: Partial<Preferences>): Promise<Preferences> {
  const current = await loadPreferences();
  const next = normalizePreferences({ ...current, ...patch });
  await put(STORE, ITEM_KEY, next);
  return next;
}
