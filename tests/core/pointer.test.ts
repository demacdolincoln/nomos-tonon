import { describe, expect, it } from "vitest";
import { pointerIntent } from "../../src/services/render/pointer";

describe("intenção do clique na partitura por modo", () => {
  it("no modo de seleção, compassos e batidas selecionam o compasso e notas são escolhidas", () => {
    expect(pointerIntent("select", "beat")).toBe("selectMeasure");
    expect(pointerIntent("select", "measure")).toBe("selectMeasure");
    expect(pointerIntent("select", "note")).toBe("pickNote");
    expect(pointerIntent("select", null)).toBe("none");
  });

  it("no modo de edição, clique fora de nota inicia a entrada e não seleciona o compasso", () => {
    expect(pointerIntent("edit", "beat")).toBe("enter");
    expect(pointerIntent("edit", "measure")).toBe("enter");
    expect(pointerIntent("edit", "note")).toBe("pickNote");
    expect(pointerIntent("edit", null)).toBe("none");
  });
});
