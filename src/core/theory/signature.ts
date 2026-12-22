/** Meio-espaços abaixo da linha de cima da pauta, em clave de sol. */
export const signatureSteps = (n: number): number[] =>
  (n >= 0 ? [0, 3, -1, 2, 5, 1, 4] : [4, 1, 5, 2, 6, 3, 7]).slice(0, Math.abs(n));
