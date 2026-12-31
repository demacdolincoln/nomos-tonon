import { describe, expect, it } from "vitest";
import type { Measure } from "../../src/core/model/score";
import {
  ENTRY_GRID, barRatioAtX, entryStartTick, pitchAtStaffY, staffStepPitch, tabStringAtY,
} from "../../src/services/render/entry";

const bar = { x: 10, y: 20, w: 200, h: 80 };
const measure: Measure = { start: 1920, duration: 1920, timeSignature: [4, 4] };

describe("entrada de notas: geometria da pauta e da tablatura", () => {
  it("mapeia a altura da pauta pela posição vertical (clave de violão com 8 abaixo)", () => {
    // linha de cima F4 (65), linha central B3 (59), linha de baixo E3 (52)
    expect(pitchAtStaffY(bar.y, bar)).toBe(65);
    expect(pitchAtStaffY(bar.y + bar.h / 2, bar)).toBe(59);
    expect(pitchAtStaffY(bar.y + bar.h, bar)).toBe(52);
    // espaços entre linhas: sol3, si3, ré4
    expect(pitchAtStaffY(bar.y + bar.h / 4, bar)).toBe(62);
    expect(pitchAtStaffY(bar.y + (3 * bar.h) / 4, bar)).toBe(55);
  });

  it("extrapola graus diatônicos fora das cinco linhas sem sair da faixa MIDI", () => {
    expect(staffStepPitch(-1)).toBe(50); // ré3 abaixo da pauta
    expect(staffStepPitch(8)).toBe(65);
    expect(staffStepPitch(9)).toBe(67); // sol4 acima da pauta
    expect(staffStepPitch(14)).toBe(76); // mi5
    expect(staffStepPitch(-8)).toBe(38); // ré2
    expect(staffStepPitch(-9)).toBe(36); // dó2
  });

  it("mapeia a altura da tablatura para a corda (topo = corda 1, base = corda 6)", () => {
    expect(tabStringAtY(bar.y, bar)).toBe(1);
    expect(tabStringAtY(bar.y + bar.h / 5, bar)).toBe(2);
    expect(tabStringAtY(bar.y + (2 * bar.h) / 5, bar)).toBe(3);
    expect(tabStringAtY(bar.y + (3 * bar.h) / 5, bar)).toBe(4);
    expect(tabStringAtY(bar.y + (4 * bar.h) / 5, bar)).toBe(5);
    expect(tabStringAtY(bar.y + bar.h, bar)).toBe(6);
  });

  it("converte o x em fração do compasso usando os limites das batidas", () => {
    const beats = [
      { x: 0, w: 100, start: 0, duration: 960 },
      { x: 100, w: 100, start: 960, duration: 960 },
    ];
    expect(barRatioAtX(0, beats, 1920)).toBe(0);
    expect(barRatioAtX(50, beats, 1920)).toBeCloseTo(0.25);
    expect(barRatioAtX(100, beats, 1920)).toBeCloseTo(0.5);
    expect(barRatioAtX(150, beats, 1920)).toBeCloseTo(0.75);
    expect(barRatioAtX(300, beats, 1920)).toBeLessThan(1);
    expect(barRatioAtX(150, [], 1920)).toBe(0);
  });

  it("encaixa o início na grade de 1/16 e não passa do fim do compasso", () => {
    expect(ENTRY_GRID).toBe(120);
    // meio do compasso (fração 0.5) no compasso 2, que começa em 1920
    expect(entryStartTick(measure, 0.5, 480)).toBe(2880);
    // 0.52 * 1920 = 998,4 -> grade de 120 => 960 (1920 + 960)
    expect(entryStartTick(measure, 0.52, 480)).toBe(2880);
    expect(entryStartTick(measure, 0.55, 480)).toBe(3000);
    // perto do fim, a semínima recua para caber no compasso
    expect(entryStartTick(measure, 1, 480)).toBe(1920 + 1920 - 480);
    expect(entryStartTick(measure, 0, 480)).toBe(1920);
    expect(entryStartTick(measure, -1, 480)).toBe(1920);
  });

  it("aceita uma duração maior que o compasso sem começar depois do fim dele", () => {
    const short: Measure = { start: 0, duration: 960, timeSignature: [2, 4] };
    expect(entryStartTick(short, 0.9, 1920)).toBe(0);
  });
});
