/** Formata uma pontuação de sugestão com duas casas e vírgula decimal (pt-BR). */
export const formatScore = (score: number): string => score.toFixed(2).replace(".", ",");
