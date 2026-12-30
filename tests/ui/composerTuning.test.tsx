// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { addNote } from "../../src/core/model/edits";
import type { Tuning } from "../../src/core/model/score";
import { defaultTuning, presetTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

// Aplicar afinação grava preferências no IndexedDB, que não existe no jsdom.
vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));
// O alphaTab precisa de um navegador de verdade; estes testes só olham o estado do Composer.
vi.mock("../../src/ui/score/ScoreView", () => ({ ScoreView: forwardRef(() => null) }));

interface Fixed { pitch: number; start: number; string: number; fret: number }

/** Composição com notas já fixadas à mão (posição manual) na afinação dada. */
function withManualPositions(fixed: Fixed[], tuning: Tuning = defaultTuning()): Loaded {
  const score = createBlankScore();
  const edits: Loaded["edits"] = {};
  let notes = score.tracks[0]!.notes;
  for (const f of fixed) {
    notes = addNote(notes, { start: f.start, duration: 480, pitch: f.pitch, voice: 1 });
    edits[notes[notes.length - 1]!.id] = { string: f.string, fret: f.fret };
  }
  score.tracks[0]!.notes = notes;
  return { name: "Estudo", result: { ok: true, score, warnings: [] }, octave: "original", tuning, capo: 0, edits };
}

let current: Loaded | null = null;

function mount(file: Loaded) {
  function Harness() {
    const [state, setState] = useState<Loaded | null>(file);
    current = state;
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  render(<Harness />);
}

/** Abre o painel de afinação e capo, escolhe a predefinição e/ou o capo e aplica. */
function applyTuning({ preset, capo }: { preset?: string; capo?: number }) {
  act(() => { fireEvent.click(screen.getAllByLabelText("abrir painel de afinação e capo")[0]!); });
  const dialog = screen.getByRole("dialog", { name: "Afinação e capo" });
  if (preset) act(() => { fireEvent.change(within(dialog).getByLabelText("Predefinição"), { target: { value: preset } }); });
  if (capo !== undefined) act(() => { fireEvent.change(within(dialog).getByLabelText("Capo (casas)"), { target: { value: String(capo) } }); });
  act(() => { fireEvent.click(within(dialog).getByText("Aplicar")); });
}
const chooseOctave = (option: string) =>
  act(() => { fireEvent.click(within(screen.getByRole("group", { name: "oitava" })).getByText(option)); });
const notice = () => screen.queryByRole("status")?.textContent ?? null;
const manualPositions = () => Object.values(current!.edits);

afterEach(cleanup);

describe("Composer: troca de afinação, capo e oitava com posições manuais (item 5.3)", () => {
  it("mantém, sem aviso, a posição manual de uma corda que a nova afinação não alterou", () => {
    // E4 na corda 2, casa 5: Padrão → Drop D só muda a corda 6
    mount(withManualPositions([{ pitch: 64, start: 0, string: 2, fret: 5 }]));

    applyTuning({ preset: "Drop D" });

    expect(manualPositions()).toEqual([{ string: 2, fret: 5 }]);
    expect(notice()).toBeNull();
  });

  it("ajusta a casa na mesma corda quando a afinação muda a própria corda, sem aviso", () => {
    mount(withManualPositions([{ pitch: 40, start: 0, string: 6, fret: 0 }]));

    applyTuning({ preset: "Drop D" });

    expect(manualPositions()).toEqual([{ string: 6, fret: 2 }]);
    expect(notice()).toBeNull();
  });

  it("o capo desloca as casas: mesma corda, casa menor, sem aviso", () => {
    mount(withManualPositions([{ pitch: 64, start: 0, string: 2, fret: 5 }]));

    applyTuning({ capo: 2 });

    expect(manualPositions()).toEqual([{ string: 2, fret: 3 }]);
    expect(notice()).toBeNull();
  });

  it("recalcula a posição que não cabe na mesma corda e avisa, no singular", () => {
    // ré grave solta (Drop D) não existe na corda 6 do Padrão
    mount(withManualPositions([
      { pitch: 38, start: 0, string: 6, fret: 0 },
      { pitch: 59, start: 480, string: 2, fret: 0 },
    ], presetTuning("Drop D")!));

    applyTuning({ preset: "Padrão" });

    expect(manualPositions()).toEqual([{ string: 2, fret: 0 }]);
    expect(notice()).toMatch(/1 posição manual não cabe/);
    expect(notice()).toMatch(/voltou à sugestão/);
    // a nota ré grave não cabe em nenhuma corda na afinação padrão: fica fora da tablatura
    expect(screen.getByRole("alert").textContent).toMatch(/fora da tablatura/);
  });

  it("um capo acima da nota recalcula e avisa", () => {
    mount(withManualPositions([{ pitch: 59, start: 0, string: 2, fret: 0 }]));

    applyTuning({ capo: 5 });

    expect(current!.edits).toEqual({});
    expect(notice()).toMatch(/1 posição manual não cabe/);
  });

  it("trocar a oitava ajusta a casa quando cabe e avisa quantas passam do braço, no plural", () => {
    mount(withManualPositions([
      { pitch: 64, start: 0, string: 2, fret: 5 },     // uma oitava acima: casa 17, cabe
      { pitch: 72, start: 480, string: 1, fret: 8 },   // casa 20: passa do braço
      { pitch: 74, start: 960, string: 1, fret: 10 },  // casa 22: passa do braço
    ]));

    chooseOctave("uma acima");

    expect(manualPositions()).toEqual([{ string: 2, fret: 17 }]);
    expect(notice()).toMatch(/2 posições manuais não cabem/);
    expect(notice()).toMatch(/voltaram à sugestão/);
  });

  it("o aviso some quando outra edição troca o arquivo", () => {
    mount(withManualPositions([{ pitch: 38, start: 0, string: 6, fret: 0 }], presetTuning("Drop D")!));
    applyTuning({ preset: "Padrão" });
    expect(notice()).not.toBeNull();

    chooseOctave("uma abaixo"); // nada a recalcular: não sobrou posição manual

    expect(notice()).toBeNull();
  });

  it("Ctrl+Z restaura a posição manual recalculada e o aviso some", () => {
    mount(withManualPositions([{ pitch: 38, start: 0, string: 6, fret: 0 }], presetTuning("Drop D")!));
    applyTuning({ preset: "Padrão" });
    expect(manualPositions()).toEqual([]);
    expect(notice()).not.toBeNull();

    act(() => { fireEvent.keyDown(document.body, { code: "KeyZ", ctrlKey: true }); });

    expect(current!.tuning.name).toBe("Drop D");
    expect(manualPositions()).toEqual([{ string: 6, fret: 0 }]);
    expect(notice()).toBeNull();
  });
});

describe("Composer: voltar às sugestões (item 5.3, P10)", () => {
  const suggestionsButton = () => screen.queryByRole("button", { name: "Voltar às sugestões" });

  it("não aparece quando não há posição manual", () => {
    mount(withManualPositions([]));

    expect(suggestionsButton()).toBeNull();
  });

  it("limpa todas as posições manuais de uma vez, avisa e desfazer restaura", () => {
    mount(withManualPositions([
      { pitch: 64, start: 0, string: 2, fret: 5 },
      { pitch: 67, start: 480, string: 1, fret: 3 },
    ]));
    expect(suggestionsButton()).not.toBeNull();

    act(() => { fireEvent.click(suggestionsButton()!); });

    expect(manualPositions()).toEqual([]);
    expect(notice()).toMatch(/sugerir|sugest/i);
    expect(suggestionsButton()).toBeNull();

    act(() => { fireEvent.keyDown(document.body, { code: "KeyZ", ctrlKey: true }); });

    expect(manualPositions()).toEqual([{ string: 2, fret: 5 }, { string: 1, fret: 3 }]);
    expect(suggestionsButton()).not.toBeNull();
  });
});
