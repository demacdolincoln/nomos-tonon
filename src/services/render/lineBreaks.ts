/**
 * Quebras de linha são estado de visualização (ADR-010): vivem com o projeto, nunca em `Score`
 * e nunca na exportação. `after` é o índice do compasso depois do qual a linha quebra.
 */

/** Mantém só quebras válidas (inteiras, dentro da peça, nunca após o último compasso), ordenadas. */
export function sanitizeLineBreaks(after: readonly number[], measureCount: number): number[] {
  return [...new Set(after)]
    .filter((m) => Number.isInteger(m) && m >= 0 && m < measureCount - 1)
    .sort((a, b) => a - b);
}

/** Liga ou desliga a quebra após um compasso. */
export function toggleLineBreak(after: readonly number[], measure: number, measureCount: number): number[] {
  const has = after.includes(measure);
  return sanitizeLineBreaks(has ? after.filter((m) => m !== measure) : [...after, measure], measureCount);
}

/** O alphaTab quebra antes do compasso informado: "após m" vira "antes de m + 1". */
export function alphaTabBreakIndexes(after: readonly number[], measureCount: number): number[] {
  return sanitizeLineBreaks(after, measureCount).map((m) => m + 1);
}
