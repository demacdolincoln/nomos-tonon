import type { Measure } from "../../core/model/score";

/** Grade de entrada de notas: 1/16 (P8, 120 ticks por semicolcheia). */
export const ENTRY_GRID = 120;

export interface RectLike {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BeatSpan {
  x: number;
  w: number;
  start: number;
  duration: number;
}

/**
 * Passo diatônico na pauta a partir da posição vertical: 0 é a linha de baixo (Mi3, 52),
 * 4 é a linha central (Si3, 59) e 8 é a linha de cima (Fá4, 65). A clave de violão soa
 * uma oitava abaixo do escrito.
 */
export function staffStepAtY(y: number, bounds: RectLike): number {
  if (bounds.h <= 0) return 4;
  const relative = (y - bounds.y) / bounds.h;
  return Math.round((1 - relative) * 8);
}

// Semitons a partir do Mi3 (52) para os sete graus diatônicos: Mi, Fá, Sol, Lá, Si, Dó, Ré.
const DIATONIC_FROM_E = [52, 53, 55, 57, 59, 60, 62];

/** Altura MIDI (soando) de um passo diatônico da pauta, extrapolando acima e abaixo. */
export function staffStepPitch(step: number): number {
  const octave = Math.floor(step / 7);
  const degree = ((step % 7) + 7) % 7;
  return DIATONIC_FROM_E[degree]! + 12 * octave;
}

/** Altura MIDI (soando) clicada numa pauta de notação, limitada à faixa válida. */
export function pitchAtStaffY(y: number, bounds: RectLike): number {
  return Math.max(0, Math.min(127, staffStepPitch(staffStepAtY(y, bounds))));
}

/** Corda (1 = aguda no topo, 6 = grave na base) correspondente ao y na tablatura. */
export function tabStringAtY(y: number, bounds: RectLike, stringCount = 6): number {
  if (stringCount <= 1) return 1;
  if (bounds.h <= 0) return 1;
  const relative = (y - bounds.y) / bounds.h;
  const line = Math.round(relative * (stringCount - 1));
  return Math.max(1, Math.min(stringCount, line + 1));
}

/**
 * Fração do compasso [0, 1) correspondente ao x clicado, interpolando dentro da batida
 * mais próxima (limites em coordenadas do alphaTab; ticks de batida na escala do alphaTab).
 */
export function barRatioAtX(x: number, beats: readonly BeatSpan[], barDuration: number): number {
  if (beats.length === 0 || barDuration <= 0) return 0;
  let best = beats[0]!;
  let bestDistance = Infinity;
  for (const beat of beats) {
    const left = beat.x;
    const right = beat.x + Math.max(1, beat.w);
    if (x >= left && x <= right) {
      best = beat;
      break;
    }
    const distance = x < left ? left - x : x - right;
    if (distance < bestDistance) {
      best = beat;
      bestDistance = distance;
    }
  }
  const width = Math.max(1, best.w);
  const fraction = Math.max(0, Math.min(1, (x - best.x) / width));
  const tick = best.start + fraction * best.duration;
  return Math.max(0, Math.min(0.999999, tick / barDuration));
}

/**
 * Início da nota nova no modelo: razão do compasso encaixada na grade de 1/16,
 * limitada para a nota caber no compasso sempre que a duração couber.
 */
export function entryStartTick(measure: Measure, ratio: number, duration: number, grid = ENTRY_GRID): number {
  const safeRatio = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
  const raw = measure.start + safeRatio * measure.duration;
  const gridStart = Math.round((raw - measure.start) / grid) * grid;
  const latestOffset = Math.max(0, measure.duration - Math.min(duration, measure.duration));
  const offset = Math.max(0, Math.min(gridStart, latestOffset));
  return measure.start + offset;
}
