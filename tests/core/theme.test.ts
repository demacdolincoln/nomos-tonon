import { describe, expect, it } from "vitest";
import { defaultScoreBackground, resolveScoreBackground, resolveTheme } from "../../src/services/render/theme";

describe("tema efetivo e fundo da partitura (item 6.4)", () => {
  it("segue o tema manual quando a raiz tem data-theme", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("sem data-theme, segue prefers-color-scheme", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
    expect(resolveTheme("desconhecido", true)).toBe("dark");
  });

  it("o fundo padrão é claro no tema claro e papel no escuro", () => {
    expect(defaultScoreBackground("light")).toBe("light");
    expect(defaultScoreBackground("dark")).toBe("paper");
  });

  it("a escolha manual de fundo prevalece sobre o tema", () => {
    expect(resolveScoreBackground(null, "light")).toBe("light");
    expect(resolveScoreBackground(null, "dark")).toBe("paper");
    expect(resolveScoreBackground("dark", "light")).toBe("dark");
    expect(resolveScoreBackground("paper", "light")).toBe("paper");
  });
});
