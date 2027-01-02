import { describe, expect, it } from "vitest";
import { structureBlocks } from "../../src/services/render/structure";

describe("faixa de estrutura (item 7.7)", () => {
  it("cobre a peça inteira quando não há rótulos", () => {
    expect(structureBlocks([], 8)).toEqual([{ startMeasure: 0, endMeasure: 7, text: null }]);
  });

  it("gera blocos proporcionais para rótulos e lacunas, preservando os compassos", () => {
    expect(structureBlocks([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 3, text: "B" },
      { startMeasure: 4, endMeasure: 5, text: "A" },
    ], 8)).toEqual([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 3, text: "B" },
      { startMeasure: 4, endMeasure: 5, text: "A" },
      { startMeasure: 6, endMeasure: 7, text: null },
    ]);
  });

  it("junta trechos vizinhos de mesmo texto e resolve sobreposição pelo rótulo mais recente", () => {
    expect(structureBlocks([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 3, text: "A" },
      { startMeasure: 2, endMeasure: 4, text: "B" },
    ], 5)).toEqual([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 4, text: "B" },
    ]);
  });

  it("recorta rótulos fora da peça e ignora medida vazia", () => {
    expect(structureBlocks([{ startMeasure: -2, endMeasure: 2, text: "A" }], 3)).toEqual([
      { startMeasure: 0, endMeasure: 2, text: "A" },
    ]);
    expect(structureBlocks([], 0)).toEqual([]);
  });
});
