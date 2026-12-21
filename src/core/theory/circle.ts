/** Posições no círculo de quintas (docs/theory.md, seção 6). */
export const fifthsIndex = (pc: number, minor: boolean): number => (((pc + (minor ? 3 : 0)) % 12) * 7) % 12;
export const majorAt = (i: number): number => (i * 7) % 12;
export const minorAt = (i: number): number => ((i * 7) % 12 + 9) % 12;
