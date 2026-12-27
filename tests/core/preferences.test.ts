import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES, normalizePreferences } from "../../src/state/preferencesStore";

describe("normalizePreferences (item 2.8)", () => {
  it("devolve os padrões quando não há valor salvo", () => {
    expect(normalizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);
  });

  it("preserva os campos válidos e mantém savingEnabled desligado por padrão", () => {
    const prefs = normalizePreferences({
      theme: "escuro",
      scoreBackground: "paper",
      tuningName: "Drop D",
      capo: 2,
    });
    expect(prefs).toEqual({
      theme: "escuro",
      scoreBackground: "paper",
      tuningName: "Drop D",
      capo: 2,
      savingEnabled: false,
    });
  });

  it("respeita savingEnabled quando explicitamente verdadeiro", () => {
    expect(normalizePreferences({ savingEnabled: true }).savingEnabled).toBe(true);
  });

  it("descarta valores inválidos", () => {
    const prefs = normalizePreferences({
      theme: "neon",
      scoreBackground: "roxo",
      tuningName: 42,
      capo: "dois",
      savingEnabled: "sim",
    });
    expect(prefs).toEqual(DEFAULT_PREFERENCES);
  });
});
