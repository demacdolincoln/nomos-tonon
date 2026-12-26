/**
 * PreferencesStore — tema, esquema de cores, afinação e opções do braço.
 * Preferências globais persistidas em IndexedDB, separadas do Score.
 */
export type Theme = "sistema" | "claro" | "escuro";

export interface Preferences {
  theme: Theme;
  // Fundo manual da partitura (sobrescreve o tema automático)
  // "claro", "papel", "escuro" — quando null, segue o tema automático
  scoreBackground: "light" | "paper" | "dark" | null;
  // Afinação atual (nome amigável); o valor real vem do core/Tuning
  tuningName: string;
  // Capo posiiton
  capo: number;
}

export const PREFERENCES_KEY = "preferencesState";