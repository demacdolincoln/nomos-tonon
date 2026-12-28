/** Voz escolhida na barra de mídia da Composição (índices do alphaTab: 0 = voz 1, 1 = voz 2). */
export type PlaybackVoice = "1" | "2" | "both";

/** Indica se uma voz do alphaTab deve soar (e ficar destacada) com a escolha atual. */
export function voiceIsAudible(selected: PlaybackVoice, voiceIndex: number): boolean {
  if (selected === "both") return true;
  return selected === "1" ? voiceIndex === 0 : voiceIndex === 1;
}

/** Faixa do controle contínuo de andamento (BPM efetivos na reprodução). */
export const MIN_PLAYBACK_BPM = 20;
export const MAX_PLAYBACK_BPM = 300;
export const DEFAULT_PLAYBACK_BPM = 90;

function safeBaseBpm(baseBpm: number): number {
  return Number.isFinite(baseBpm) && baseBpm > 0 ? baseBpm : DEFAULT_PLAYBACK_BPM;
}

/** Limita o BPM de reprodução à faixa do controle e arredonda para inteiro. */
export function clampPlaybackBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_PLAYBACK_BPM;
  return Math.max(MIN_PLAYBACK_BPM, Math.min(MAX_PLAYBACK_BPM, Math.round(bpm)));
}

/** Fator de velocidade do alphaTab (1 = tempo declarado da peça) para um BPM efetivo. */
export function playbackSpeedForBpm(baseBpm: number, bpm: number): number {
  return clampPlaybackBpm(bpm) / safeBaseBpm(baseBpm);
}

/** BPM efetivo (arredondado e limitado) a partir do tempo da peça e do fator do alphaTab. */
export function bpmForPlaybackSpeed(baseBpm: number, speed: number): number {
  const base = safeBaseBpm(baseBpm);
  if (!Number.isFinite(speed) || speed <= 0) return clampPlaybackBpm(base);
  return clampPlaybackBpm(base * speed);
}

/** Estado de reprodução em ticks: usado para achar o compasso e as batidas ativas. */
export interface TimedMeasure {
  start: number;
  duration: number;
}

export interface TimedItem {
  id: number;
  start: number;
  duration: number;
}

/** Índice do compasso que contém o tick (início inclusivo, fim exclusivo), ou null fora da peça. */
export function measureAtTick(measures: readonly TimedMeasure[], tick: number): number | null {
  for (let i = 0; i < measures.length; i++) {
    const measure = measures[i]!;
    if (tick >= measure.start && tick < measure.start + measure.duration) return i;
  }
  return null;
}

/** Ids dos itens ativos no tick (início inclusivo, fim exclusivo), em ordem estável. */
export function activeIdsAt(items: readonly TimedItem[], tick: number): number[] {
  const ids: number[] = [];
  for (const item of items) {
    if (item.duration > 0 && tick >= item.start && tick < item.start + item.duration) ids.push(item.id);
  }
  return ids.sort((a, b) => a - b);
}
