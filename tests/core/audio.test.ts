import { describe, expect, it } from "vitest";
import { createPlayer, type AudioLike } from "../../src/services/audio/player";
import { chordEvents, scaleEvents, ticksToSeconds } from "../../src/services/audio/schedule";

function fake() {
  const starts: number[] = [];
  let disconnected = 0;
  const node = () => ({ connect: () => {}, disconnect: () => { disconnected++; } });
  const context = {
    currentTime: 10, sampleRate: 1000, destination: {},
    resume: async () => {},
    createGain: () => ({ ...node(), gain: { value: 1 } }),
    createBuffer: (_c: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => ({ ...node(), buffer: null, start: (t: number) => starts.push(t), stop: () => {} }),
  } as unknown as AudioLike;
  return { context, starts, disconnected: () => disconnected };
}

describe("agendamento", () => {
  it("converte ticks (PPQ 480) em segundos", () => expect(ticksToSeconds(480, 120)).toBe(0.5));
  it("a escala sobe da tônica até a oitava", () => {
    const events = scaleEvents([4, 6, 7, 9, 11, 0, 2]);
    expect(events.map((e) => e.midi)).toEqual([52, 54, 55, 57, 59, 60, 62, 64]);
    expect(events.map((e) => e.tick)).toEqual([0, 240, 480, 720, 960, 1200, 1440, 1680]);
  });
  it("o acorde sobe a partir da fundamental", () => {
    expect(chordEvents([9, 0, 4]).map((e) => e.midi)).toEqual([57, 60, 64]);
  });
});

describe("player", () => {
  it("agenda cada nota a partir do tempo atual e para tudo", () => {
    const audio = fake();
    const player = createPlayer(() => audio.context);
    player.play(chordEvents([0, 4, 7]), 120);
    expect(audio.starts).toHaveLength(3);
    expect(audio.starts[0]).toBeGreaterThanOrEqual(10);
    player.stop();
    expect(audio.disconnected()).toBe(1);
  });
});
