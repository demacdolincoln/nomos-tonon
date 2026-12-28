import { describe, expect, it } from "vitest";
import {
  CAPO_MAX,
  PRESET_TUNINGS,
  clampCapo,
  defaultTuning,
  isPreset,
  midiToNoteName,
  presetNames,
  presetTuning,
  resolveTuning,
  stringsToTuning,
  tuningToStrings,
} from "../../src/core/tuning";

describe("helper de afinações (itens 2.6/5.4)", () => {
  it("expõe as predefinições Padrão, Drop D e DADGAD", () => {
    expect(presetNames()).toEqual(["Padrão", "Drop D", "DADGAD"]);
    expect(PRESET_TUNINGS["Padrão"]!.strings).toEqual([40, 45, 50, 55, 59, 64]);
    expect(PRESET_TUNINGS["Drop D"]!.strings).toEqual([38, 45, 50, 55, 59, 64]);
    expect(PRESET_TUNINGS["DADGAD"]!.strings).toEqual([38, 45, 50, 55, 57, 62]);
  });

  it("isPreset reconhece apenas os nomes conhecidos", () => {
    expect(isPreset("Padrão")).toBe(true);
    expect(isPreset("Drop D")).toBe(true);
    expect(isPreset("DADGAD")).toBe(true);
    expect(isPreset("Personalizada")).toBe(false);
    expect(isPreset("Qualquer outra")).toBe(false);
  });

  it("presetTuning devolve uma cópia ou undefined", () => {
    const t = presetTuning("Drop D");
    expect(t).toEqual({ name: "Drop D", strings: [38, 45, 50, 55, 59, 64] });
    expect(t).not.toBe(PRESET_TUNINGS["Drop D"]);
    expect(presetTuning("Personalizada")).toBeUndefined();
  });

  it("tuningToStrings e stringsToTuning não compartilham o array", () => {
    const t = stringsToTuning("Personalizada", [40, 45, 50, 55, 57, 62]);
    const strings = tuningToStrings(t);
    expect(strings).toEqual([40, 45, 50, 55, 57, 62]);
    strings.push(99);
    expect(t.strings).toHaveLength(6);
  });

  it("defaultTuning devolve Padrão", () => {
    expect(defaultTuning()).toEqual({ name: "Padrão", strings: [40, 45, 50, 55, 59, 64] });
  });

  it("resolveTuning usa predefinição pelo nome, personalizada pelas cordas e cai no padrão", () => {
    expect(resolveTuning("DADGAD")).toEqual(PRESET_TUNINGS["DADGAD"]);
    expect(resolveTuning("Minha", [38, 45, 50, 55, 57, 62])).toEqual({
      name: "Minha",
      strings: [38, 45, 50, 55, 57, 62],
    });
    expect(resolveTuning("Minha")).toEqual(defaultTuning());
    expect(resolveTuning(undefined, [1, 2, 3])).toEqual(defaultTuning());
    expect(resolveTuning("Padrão", [1, 2, 3, 4, 5, 6])).toEqual(PRESET_TUNINGS["Padrão"]);
  });

  it("clampCapo limita entre 0 e CAPO_MAX e trata inválidos", () => {
    expect(clampCapo(-3)).toBe(0);
    expect(clampCapo(5)).toBe(5);
    expect(clampCapo(99)).toBe(CAPO_MAX);
    expect(clampCapo(Number.NaN)).toBe(0);
    expect(clampCapo(2.9)).toBe(2);
  });

  it("midiToNoteName grafa nota e oitava (C4 = 60)", () => {
    expect(midiToNoteName(40)).toBe("E2");
    expect(midiToNoteName(60)).toBe("C4");
    expect(midiToNoteName(64)).toBe("E4");
    expect(midiToNoteName(61)).toBe("C♯4");
  });
});
