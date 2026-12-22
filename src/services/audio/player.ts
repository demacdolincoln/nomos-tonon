import { ticksToSeconds, type NoteEvent } from "./schedule";

export type AudioLike = Pick<AudioContext,
  "currentTime" | "sampleRate" | "destination" | "resume" | "createGain" | "createBuffer" | "createBufferSource">;

/** Corda dedilhada (Karplus-Strong). */
function pluck(context: AudioLike, midi: number, seconds: number): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * seconds), rate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(rate / (440 * 2 ** ((midi - 69) / 12))));
  for (let i = 0; i < data.length; i++) {
    const sample = i < period
      ? Math.random() * 2 - 1
      : 0.498 * ((data[i - period] ?? 0) + (data[i - period + 1] ?? 0));
    data[i] = sample * Math.min(1, (data.length - i) / (rate * 0.05));
  }
  return buffer;
}

export function createPlayer(makeContext: () => AudioLike) {
  let context: AudioLike | undefined;
  let output: GainNode | undefined;

  const stop = () => {
    output?.disconnect();
    output = undefined;
  };

  /** Devolve a duração total em segundos. */
  const play = (events: NoteEvent[], bpm = 90): number => {
    stop();
    context ??= makeContext();
    void context.resume();
    output = context.createGain();
    output.gain.value = 0.25;
    output.connect(context.destination);
    let end = 0;
    for (const { midi, tick, duration } of events) {
      const at = ticksToSeconds(tick, bpm);
      const length = ticksToSeconds(duration, bpm);
      const source = context.createBufferSource();
      source.buffer = pluck(context, midi, length);
      source.connect(output);
      source.start(context.currentTime + 0.05 + at);
      end = Math.max(end, at + length);
    }
    return end;
  };

  return { play, stop };
}
