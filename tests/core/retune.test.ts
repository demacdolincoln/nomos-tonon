import { describe, expect, it } from "vitest";
import { retuneEdits } from "../../src/core/fingering/retune";
import { suggestFingering } from "../../src/core/fingering/suggest";
import type { Note, Tuning } from "../../src/core/model/score";

const STD: Tuning = { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] };
const DROP_D: Tuning = { name: "Drop D", strings: [38, 45, 50, 55, 59, 64] };
const note = (id: string, pitch: number, start = 0, voice: 1 | 2 = 1): Note => ({ id, start, duration: 480, pitch, voice });
const base = (tracks: Note[][], extra: Partial<Parameters<typeof retuneEdits>[0]> = {}) =>
  ({ tracks, track: 0, added: [], removed: [], octaveShift: 0, ...extra });

describe("retuneEdits (item 5.3)", () => {
  it("mantém a posição manual de uma corda que a nova afinação não mexeu (regressão: a casa era recalculada pela corda errada)", () => {
    // E4 na corda 2 (si), casa 5. Padrão → Drop D só muda a corda 6.
    const result = retuneEdits(base([[note("a", 64)]]), { a: { string: 2, fret: 5 } }, DROP_D);

    expect(result).toEqual({ edits: { a: { string: 2, fret: 5 } }, incompatible: [] });
  });

  it("mantém a posição manual válida em qualquer corda não alterada", () => {
    const notes = [note("g", 55, 0), note("d", 50, 480), note("a", 45, 960)];
    const edits = { g: { string: 3, fret: 0 }, d: { string: 4, fret: 0 }, a: { string: 5, fret: 0 } };

    const result = retuneEdits(base([notes]), edits, DROP_D);

    expect(result.edits).toEqual(edits);
    expect(result.incompatible).toEqual([]);
  });

  describe("mesma corda, casa ajustada para manter a altura", () => {
    it("a nota que muda de afinação na própria corda continua nela (mi grave solta vira casa 2 em Drop D)", () => {
      const result = retuneEdits(base([[note("e2", 40), note("b", 59, 480)]]), { e2: { string: 6, fret: 0 }, b: { string: 2, fret: 0 } }, DROP_D);

      expect(result.edits).toEqual({ e2: { string: 6, fret: 2 }, b: { string: 2, fret: 0 } });
      expect(result.incompatible).toEqual([]);
    });

    it("o capo desloca as casas: mesma corda, casa menor", () => {
      // E4 na corda 2, casa 5; com capo 2 a mesma altura é a casa 3 (contada a partir do capo)
      const result = retuneEdits(base([[note("a", 64)]]), { a: { string: 2, fret: 5 } }, STD, 2);

      expect(result).toEqual({ edits: { a: { string: 2, fret: 3 } }, incompatible: [] });
    });

    it("a oitava global soma 12 semitons: mesma corda, 12 casas acima quando cabe", () => {
      const result = retuneEdits(base([[note("a", 64), note("b", 59, 480)]], { octaveShift: 12 }), { a: { string: 2, fret: 5 }, b: { string: 2, fret: 0 } }, STD);

      expect(result.edits).toEqual({ a: { string: 2, fret: 17 }, b: { string: 2, fret: 12 } });
      expect(result.incompatible).toEqual([]);
    });
  });

  describe("posição que não cabe na mesma corda: sai de `edits` e é listada (nunca em silêncio)", () => {
    it("Drop D → Padrão: ré grave solta não existe na corda 6 afinada em mi", () => {
      const result = retuneEdits(base([[note("d2", 38)]]), { d2: { string: 6, fret: 0 } }, STD);

      expect(result.incompatible).toEqual(["d2"]);
      expect(result.edits).toEqual({});
    });

    it("nota abaixo do capo", () => {
      const result = retuneEdits(base([[note("b", 59)]]), { b: { string: 2, fret: 0 } }, STD, 5);

      expect(result.incompatible).toEqual(["b"]);
      expect(result.edits).toEqual({});
    });

    it("oitava para baixo leva a nota abaixo da corda solta", () => {
      const result = retuneEdits(base([[note("a", 64)]], { octaveShift: -12 }), { a: { string: 2, fret: 5 } }, STD);

      expect(result.incompatible).toEqual(["a"]);
    });

    it("oitava para cima passa do último traste", () => {
      // dó5 na corda 1, casa 8; uma oitava acima seria a casa 20 (o braço vai até a 19)
      const result = retuneEdits(base([[note("c", 72)]], { octaveShift: 12 }), { c: { string: 1, fret: 8 } }, STD);

      expect(result.incompatible).toEqual(["c"]);
      expect(result.edits).toEqual({});
    });

    it("libera a restrição manual e deixa o algoritmo sugerir outra corda/casa pelo contexto", () => {
      // si4 solta na corda 2, mas com capo 5 a corda 2 já começa em mi4: a nota tem de ir para outra corda
      const notes = [note("b", 59)];
      const result = retuneEdits(base([notes]), { b: { string: 2, fret: 0 } }, STD, 5);

      expect(result).toEqual({ edits: {}, incompatible: ["b"] });
      const suggested = suggestFingering(notes, STD, 5);
      expect(suggested[0]!.string).toBeDefined();
      expect(suggested[0]!.fret).toBeDefined();
      expect(suggested[0]!.positionSource).toBe("suggested");
      expect((STD.strings[6 - suggested[0]!.string!] ?? 0) + 5 + suggested[0]!.fret!).toBe(59);
    });

    it("nota inalcançável fica sem corda/casa e mantém a altura na partitura", () => {
      const notes = [note("d2", 38)];
      const result = retuneEdits(base([notes]), { d2: { string: 6, fret: 0 } }, STD);

      expect(result).toEqual({ edits: {}, incompatible: ["d2"] });
      const suggested = suggestFingering(notes, STD, 0);
      expect(suggested[0]!.string).toBeUndefined();
      expect(suggested[0]!.fret).toBeUndefined();
      expect(suggested[0]!.pitch).toBe(38);
    });
  });

  it("confere também as notas das outras trilhas, para não deixar posição inválida esperando a troca de trilha", () => {
    const tracks = [[note("a", 64)], [note("x", 38), note("y", 59, 480)]];
    const edits = { a: { string: 2, fret: 5 }, x: { string: 6, fret: 0 }, y: { string: 2, fret: 0 } };

    const result = retuneEdits(base(tracks), edits, STD);

    expect(result.incompatible).toEqual(["x"]);
    expect(Object.keys(result.edits).sort()).toEqual(["a", "y"]);
  });

  it("considera os baixos acrescentados (sem oitava global) e ignora notas removidas", () => {
    const added = [note("b0", 45, 0, 2)];
    const tracks = [[note("gone", 64, 480)]];
    const edits = { b0: { string: 5, fret: 0 }, gone: { string: 2, fret: 5 } };

    const result = retuneEdits(base(tracks, { added, removed: ["gone"], octaveShift: 0 }), edits, DROP_D);

    expect(result.edits).toEqual({ b0: { string: 5, fret: 0 } });
    expect(result.incompatible).toEqual([]);
  });

  it("baixos acrescentados não acompanham a oitava global", () => {
    const added = [note("b0", 45, 0, 2)];

    const result = retuneEdits(base([[]], { added, octaveShift: 12 }), { b0: { string: 5, fret: 0 } }, STD);

    expect(result.edits).toEqual({ b0: { string: 5, fret: 0 } });
  });

  it("duas notas simultâneas que passariam a ocupar a mesma corda ficam fora e são listadas", () => {
    // acorde de duas notas na mesma corda 6 (impossível); a conciliação não pode aceitar as duas
    const result = retuneEdits(base([[note("p", 40, 0), note("q", 42, 0, 2)]]), { p: { string: 6, fret: 0 }, q: { string: 6, fret: 2 } }, STD);

    expect(result.incompatible.sort()).toEqual(["p", "q"]);
    expect(result.edits).toEqual({});
  });

  it("não lista como incompatível a posição de uma nota que não existe mais", () => {
    const result = retuneEdits(base([[note("a", 64)]]), { fantasma: { string: 1, fret: 0 } }, STD);

    expect(result).toEqual({ edits: {}, incompatible: [] });
  });

  it("sem posições manuais não há nada a fazer", () => {
    expect(retuneEdits(base([[note("a", 64)]]), {}, DROP_D)).toEqual({ edits: {}, incompatible: [] });
  });
});
