// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScoreView } from "../../src/ui/score/ScoreView";
import type { SectionLabel } from "../../src/core/model/score";

vi.mock("../../src/services/render/scoreRenderer", () => ({
  createScoreRenderer: () => ({
    colors: vi.fn(), loadMusicXml: vi.fn(), setSpeed: vi.fn(), setVoice: vi.fn(),
    setEntryMode: vi.fn(), setSelection: vi.fn(), setLineBreaks: vi.fn(),
    selectionRects: () => [],
    getMeasureRect: (measure: number) => ({ x: measure * 50, y: 100, w: 50, h: 80 }),
    getOutOfScaleNoteRects: () => [], getOutOfTabNoteRects: () => [],
    playPause: vi.fn(), restart: vi.fn(), destroy: vi.fn(),
  }),
}));

vi.mock("../../src/state", () => ({
  loadViewState: () => Promise.resolve({ scoreBackground: null }),
  updateViewState: vi.fn(() => Promise.resolve({ scoreBackground: null })),
}));

function renderScore(sections: SectionLabel[], measureCount = 8) {
  const onSelectSection = vi.fn();
  render(
    <ScoreView
      xml="<score-partwise/>"
      selection={[]}
      speed={1}
      voice="both"
      pickedNote={null}
      onSelect={() => {}}
      onSelectSection={onSelectSection}
      onSelectElement={() => {}}
      onPickNote={() => {}}
      entryMode={false}
      onEntryPoint={() => {}}
      onFretEntry={() => {}}
      onPlayingChange={() => {}}
      lineBreaksAfter={[]}
      measureCount={measureCount}
      sections={sections}
      scalePcs={undefined}
    />,
  );
  return { onSelectSection };
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});
afterEach(cleanup);

describe("ScoreView: rótulos e faixa de estrutura (item 7.7)", () => {
  it("mostra a faixa de estrutura opcional em blocos proporcionais da peça inteira", () => {
    renderScore([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 3, text: "B" },
      { startMeasure: 4, endMeasure: 5, text: "A" },
    ]);
    expect(screen.queryByRole("list", { name: "faixa de estrutura" })).toBeNull();

    act(() => { fireEvent.click(screen.getByRole("switch", { name: "faixa de estrutura" })); });
    const list = screen.getByRole("list", { name: "faixa de estrutura" });
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
      "A: compassos 1 a 2",
      "B: compassos 3 a 4",
      "A: compassos 5 a 6",
      "Sem rótulo: compassos 7 a 8",
    ]);
    expect(items.map((item) => (item as HTMLElement).style.flexGrow)).toEqual(["2", "2", "2", "2"]);
    expect(list).toBeTruthy();
  });

  it("clicar no rótulo seleciona o trecho; Shift+clique pede também os de mesmo nome", async () => {
    const { onSelectSection } = renderScore([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 3, text: "B" },
    ], 4);
    const label = await waitFor(() => screen.getByRole("button", { name: "Rótulo “A” (compasso 1 a 2)" }));

    fireEvent.click(label);
    expect(onSelectSection).toHaveBeenLastCalledWith({ startMeasure: 0, endMeasure: 1, text: "A" }, false);
    fireEvent.click(label, { shiftKey: true });
    expect(onSelectSection).toHaveBeenLastCalledWith({ startMeasure: 0, endMeasure: 1, text: "A" }, true);
  });

  it("empilha rótulos sobrepostos em no máximo dois níveis", async () => {
    renderScore([
      { startMeasure: 0, endMeasure: 2, text: "A" },
      { startMeasure: 1, endMeasure: 3, text: "B" },
      { startMeasure: 2, endMeasure: 4, text: "C" },
    ], 5);
    const labels = await waitFor(() => [
      screen.getByRole("button", { name: "Rótulo “A” (compasso 1 a 3)" }),
      screen.getByRole("button", { name: "Rótulo “B” (compasso 2 a 4)" }),
      screen.getByRole("button", { name: "Rótulo “C” (compasso 3 a 5)" }),
    ]);
    expect(labels.map((label) => label.dataset.level)).toEqual(["0", "1", "1"]);
  });
});
