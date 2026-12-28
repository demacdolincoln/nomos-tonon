/**
 * Helper de afinações e capo (itens 2.6/5.4).
 *
 * Predefinições do violão clássico (MIDI, da corda 6 à 1; C4 = 60):
 *   Padrão:  E2 A2 D3 G3 B3 E4  → [40, 45, 50, 55, 59, 64]
 *   Drop D:  D2 A2 D3 G3 B3 E4  → [38, 45, 50, 55, 59, 64]
 *   DADGAD:  D2 A2 D3 G3 A3 D4  → [38, 45, 50, 55, 57, 62]
 */
import type { Tuning } from "./model/score";

/** Afinações predefinidas, indexadas pelo nome amigável. */
export const PRESET_TUNINGS: Record<string, Tuning> = {
  "Padrão": { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] },
  "Drop D": { name: "Drop D", strings: [38, 45, 50, 55, 59, 64] },
  "DADGAD": { name: "DADGAD", strings: [38, 45, 50, 55, 57, 62] },
};

const PRESET_NAMES = ["Padrão", "Drop D", "DADGAD"] as const;

/** Nomes das predefinições, em ordem de exibição. */
export function presetNames(): string[] {
  return [...PRESET_NAMES];
}

/** Devolve true quando o nome corresponde a uma predefinição conhecida. */
export function isPreset(name: string): boolean {
  return (PRESET_NAMES as readonly string[]).includes(name);
}

/** Devolve uma cópia da predefinição, ou undefined se o nome não for conhecido. */
export function presetTuning(name: string): Tuning | undefined {
  const preset = PRESET_TUNINGS[name];
  return preset ? { name: preset.name, strings: [...preset.strings] } : undefined;
}

/** Devolve as cordas (MIDI, da 6ª à 1ª) de uma afinação. */
export function tuningToStrings(tuning: Tuning): number[] {
  return [...tuning.strings];
}

/** Cria um objeto Tuning a partir de um nome e das cordas (MIDI, da 6ª à 1ª). */
export function stringsToTuning(name: string, strings: readonly number[]): Tuning {
  return { name, strings: [...strings] };
}

/** Afinação padrão (Padrão). */
export function defaultTuning(): Tuning {
  const preset = PRESET_TUNINGS["Padrão"]!;
  return { name: preset.name, strings: [...preset.strings] };
}

function validStrings(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 6 &&
    value.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 127)
  );
}

/**
 * Resolve uma afinação persistida: predefinição pelo nome tem prioridade;
 * caso contrário, usa as cordas salvas (personalizada) ou cai no Padrão.
 */
export function resolveTuning(name: string | undefined, strings?: unknown): Tuning {
  if (name !== undefined && isPreset(name)) return presetTuning(name)!;
  if (validStrings(strings)) {
    const trimmed = typeof name === "string" ? name.trim() : "";
    return { name: trimmed || "Personalizada", strings: [...strings] };
  }
  return defaultTuning();
}

/** Maior casa permitida para o capo. */
export const CAPO_MAX = 12;

/** Limita o valor do capo a um inteiro entre 0 e CAPO_MAX. */
export function clampCapo(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(CAPO_MAX, Math.trunc(value)));
}

const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

/** Nome da nota com oitava a partir do MIDI (C4 = 60), ex.: "E2". */
export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${SHARP_NAMES[((midi % 12) + 12) % 12]}${octave}`;
}
