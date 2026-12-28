import { describe, expect, it } from "vitest";
import {
  canRedo, canUndo, pushHistory, redoHistory, replacePresent, startHistory, syncHistory, undoHistory,
} from "../../src/state/history";

describe("histórico de edições (item 7.9)", () => {
  it("começa sem nada a desfazer nem refazer", () => {
    const h = startHistory("a");
    expect(h.present).toBe("a");
    expect(canUndo(h)).toBe(false);
    expect(canRedo(h)).toBe(false);
  });

  it("desfaz e refaz uma edição por vez, na ordem", () => {
    let h = startHistory("a");
    h = pushHistory(h, "b");
    h = pushHistory(h, "c");
    h = undoHistory(h);
    expect(h.present).toBe("b");
    h = undoHistory(h);
    expect(h.present).toBe("a");
    expect(canUndo(h)).toBe(false);
    h = redoHistory(h);
    h = redoHistory(h);
    expect(h.present).toBe("c");
    expect(canRedo(h)).toBe(false);
  });

  it("desfazer sem passado e refazer sem futuro não mudam nada", () => {
    const h = startHistory("a");
    expect(undoHistory(h)).toBe(h);
    expect(redoHistory(h)).toBe(h);
  });

  it("uma edição nova depois de desfazer descarta o futuro", () => {
    let h = pushHistory(startHistory("a"), "b");
    h = undoHistory(h);
    h = pushHistory(h, "x");
    expect(canRedo(h)).toBe(false);
    expect(undoHistory(h).present).toBe("a");
  });

  it("aplica a função de ajuste ao estado restaurado (ex.: manter quebras de linha atuais)", () => {
    let h = pushHistory(startHistory({ n: 1, breaks: [] as number[] }), { n: 2, breaks: [] });
    h = undoHistory(h, (s) => ({ ...s, breaks: [3] }));
    expect(h.present).toEqual({ n: 1, breaks: [3] });
    h = redoHistory(h, (s) => ({ ...s, breaks: [3] }));
    expect(h.present).toEqual({ n: 2, breaks: [3] });
  });

  describe("replacePresent (dados fora do histórico, como quebras de linha)", () => {
    it("troca o estado atual sem criar passo e preserva desfazer e refazer", () => {
      let h = pushHistory(startHistory("a"), "b");
      h = pushHistory(h, "c");
      h = undoHistory(h);

      const replaced = replacePresent(h, "b+quebra");

      expect(replaced.present).toBe("b+quebra");
      expect(replaced.past).toEqual(["a"]);
      expect(replaced.future).toEqual(["c"]);
    });

    it("o estado trocado continua sendo reconhecido como o da própria interface (não reinicia)", () => {
      const replaced = replacePresent(pushHistory(startHistory("a"), "b"), "b+quebra");

      expect(syncHistory(replaced, "b+quebra")).toBe(replaced);
    });
  });

  describe("syncHistory (regressão: o histórico era zerado a cada edição)", () => {
    it("sem arquivo, não há histórico", () => {
      expect(syncHistory(null, null)).toBeNull();
      expect(syncHistory(startHistory("a"), null)).toBeNull();
    });

    it("com arquivo e sem histórico, começa um", () => {
      expect(syncHistory(null, "a")?.present).toBe("a");
    });

    it("o arquivo recebido ser o mesmo estado atual preserva o histórico", () => {
      const h = pushHistory(startHistory("a"), "b");
      expect(syncHistory(h, "b")).toBe(h);
      expect(canUndo(syncHistory(h, "b")!)).toBe(true);
    });

    it("um arquivo que não veio do histórico (novo, importado, aberto) reinicia", () => {
      const h = pushHistory(startHistory("a"), "b");
      const s = syncHistory(h, "outro")!;
      expect(s.present).toBe("outro");
      expect(canUndo(s)).toBe(false);
      expect(canRedo(s)).toBe(false);
    });
  });
});
