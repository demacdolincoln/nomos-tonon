/**
 * ViewState global — fundo da partitura.
 * As quebras de linha são por projeto: ficam em `Project.lineBreaksAfter` (ADR-010).
 * Nunca é exportado (fica interno ao aplicativo).
 */
export interface ViewState {
  scoreBackground: "light" | "paper" | "dark" | null;
}

export const VIEW_STATE_KEY = "viewState";