/**
 * ViewState — quebras de linha e fundo da partitura.
 * Persistido em IndexedDB junto ao projeto e preferências globais.
 * Nunca é exportado (fica interno ao aplicativo).
 */
export interface ViewState {
  lineBreaksAfter: number[];
  scoreBackground: "light" | "paper" | "dark" | null;
}

export const VIEW_STATE_KEY = "viewState";