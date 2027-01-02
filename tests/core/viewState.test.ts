import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW_STATE, normalizeViewState } from "../../src/state/viewStore";

describe("normalizeViewState (item 2.2)", () => {
  it("devolve o padrão quando não há valor salvo", () => {
    expect(normalizeViewState(undefined)).toEqual(DEFAULT_VIEW_STATE);
    expect(DEFAULT_VIEW_STATE).toEqual({ scoreBackground: null });
  });

  it("preserva um fundo manual válido", () => {
    for (const scoreBackground of ["light", "paper", "dark"] as const) {
      expect(normalizeViewState({ scoreBackground })).toEqual({ scoreBackground });
    }
  });

  it("descarta fundo inválido e campos que não pertencem ao ViewState", () => {
    expect(normalizeViewState({ scoreBackground: "roxo", lineBreaksAfter: [1, 2] })).toEqual({
      scoreBackground: null,
    });
  });
});
