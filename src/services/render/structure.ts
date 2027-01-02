import type { SectionLabel } from "../../core/model/score";

/** Bloco da faixa de estrutura: trecho contínuo de compassos, com o texto do rótulo (ou vazio). */
export interface StructureBlock {
  startMeasure: number;
  endMeasure: number;
  text: string | null;
}

/**
 * Divide a peça em blocos contínuos e proporcionais ao número de compassos.
 * Rótulos sobrepostos são resolvidos pelo mais recente; lacunas viram blocos sem texto.
 */
export function structureBlocks(sections: readonly SectionLabel[], measureCount: number): StructureBlock[] {
  if (!Number.isInteger(measureCount) || measureCount <= 0) return [];
  const clamped = sections.flatMap((section, order) => {
    const start = Math.max(0, Math.min(measureCount - 1, section.startMeasure));
    const end = Math.max(start, Math.min(measureCount - 1, section.endMeasure));
    const text = section.text.trim();
    return text ? [{ start, end, text, order }] : [];
  });
  const bounds = new Set<number>([0, measureCount]);
  for (const s of clamped) {
    bounds.add(s.start);
    bounds.add(s.end + 1);
  }
  const sorted = [...bounds].sort((a, b) => a - b);
  const blocks: StructureBlock[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i]!;
    const end = sorted[i + 1]! - 1;
    if (end < start) continue;
    let chosen: (typeof clamped)[number] | undefined;
    for (const s of clamped) {
      if (s.start <= start && s.end >= end) chosen = s;
    }
    const text = chosen?.text ?? null;
    const last = blocks[blocks.length - 1];
    if (last && last.endMeasure + 1 === start && last.text === text) last.endMeasure = end;
    else blocks.push({ startMeasure: start, endMeasure: end, text });
  }
  return blocks;
}
