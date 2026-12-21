/** Posições no círculo de quintas (docs/theory.md, seção 6). */
export const fifthsIndex = (pc: number, minor: boolean): number => (((pc + (minor ? 3 : 0)) % 12) * 7) % 12;
export const majorAt = (i: number): number => (i * 7) % 12;
export const minorAt = (i: number): number => ((i * 7) % 12 + 9) % 12;
/** Índices (0 a 11) das notas de um acorde: cromáticos (tonal) ou por quintas. */
export const chordPositions = (tones: number[], tonal: boolean): number[] =>
  tones.map((pc) => (tonal ? pc : fifthsIndex(pc, false)));
