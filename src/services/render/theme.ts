export type Theme = "light" | "dark";
export type ScoreBackground = "light" | "paper" | "dark";

/** Tema efetivo: o atributo da raiz (`data-theme`) vence; sem ele, segue o sistema. */
export function resolveTheme(rootTheme: string | null, prefersDark: boolean): Theme {
  if (rootTheme === "light" || rootTheme === "dark") return rootTheme;
  return prefersDark ? "dark" : "light";
}

/** Fundo padrão da partitura por tema (ui-spec 5.2.4): claro no claro, papel no escuro. */
export function defaultScoreBackground(theme: Theme): ScoreBackground {
  return theme === "dark" ? "paper" : "light";
}

/** Escolha manual de fundo prevalece; sem ela, vale o padrão do tema. */
export function resolveScoreBackground(manual: ScoreBackground | null, theme: Theme): ScoreBackground {
  return manual ?? defaultScoreBackground(theme);
}
