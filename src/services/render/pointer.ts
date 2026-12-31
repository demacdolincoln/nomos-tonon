/**
 * Modo de interação da partitura:
 * - `select` (padrão): clique escolhe compassos; ações valem para os compassos selecionados.
 * - `edit`: clique numa nota escolhe a nota individual; clique na pauta/tablatura entra nota.
 */
export type ScoreMode = "select" | "edit";

export type PointerHit = "note" | "beat" | "measure" | null;

/**
 * Intenção do clique na partitura conforme o modo e o elemento atingido.
 * `pickNote` escolhe a nota; `enter` abre a entrada de nota (pauta ou casa na tablatura);
 * `selectMeasure` seleciona o compasso. Em `edit`, clicar em qualquer ponto da pauta/tablatura
 * que não seja uma nota existente inicia a entrada — nunca seleciona o compasso inteiro.
 */
export type PointerIntent = "pickNote" | "enter" | "selectMeasure" | "none";

export function pointerIntent(mode: ScoreMode, hit: PointerHit): PointerIntent {
  if (!hit) return "none";
  if (hit === "note") return "pickNote";
  return mode === "edit" ? "enter" : "selectMeasure";
}
