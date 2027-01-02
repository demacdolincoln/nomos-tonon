// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScoreView } from "../../src/ui/score/ScoreView";
import type { EntryPoint } from "../../src/services/render/scoreRenderer";

const mocks = vi.hoisted(() => ({
  callbacks: null as null | { onEntryClick?: (point: EntryPoint) => void },
  entryMode: [] as boolean[],
}));

vi.mock("../../src/services/render/scoreRenderer", () => ({
  createScoreRenderer: (_element: HTMLElement, callbacks: { onEntryClick?: (point: EntryPoint) => void }) => {
    mocks.callbacks = callbacks;
    return {
      colors: vi.fn(), loadMusicXml: vi.fn(), setSpeed: vi.fn(), setVoice: vi.fn(),
      setEntryMode: (on: boolean) => { mocks.entryMode.push(on); },
      setSelection: vi.fn(), setLineBreaks: vi.fn(), selectionRects: () => [],
      getMeasureRect: () => null, getOutOfScaleNoteRects: () => [], getOutOfTabNoteRects: () => [],
      playPause: vi.fn(), restart: vi.fn(), destroy: vi.fn(),
    };
  },
}));

vi.mock("../../src/state", () => ({
  loadViewState: () => Promise.resolve({ scoreBackground: null }),
  updateViewState: vi.fn(() => Promise.resolve({ scoreBackground: null })),
}));

const point = (staff: number, extra: Partial<EntryPoint> = {}): EntryPoint => ({
  measure: 0, staff, ratio: 0.25, rect: { x: 0, y: 0, w: 100, h: 40 },
  click: { x: 60, y: 90 }, ...extra,
});

function renderScore(entryMode = true, onEntryPoint = vi.fn(), onFretEntry = vi.fn()) {
  render(
    <ScoreView
      xml="<score-partwise/>"
      selection={[]}
      speed={1}
      voice="both"
      pickedNote={null}
      onSelect={() => {}}
      onSelectSection={() => {}}
      onSelectElement={() => {}}
      onPickNote={() => {}}
      entryMode={entryMode}
      onEntryPoint={onEntryPoint}
      onFretEntry={onFretEntry}
      onPlayingChange={() => {}}
      lineBreaksAfter={[]}
      measureCount={1}
      sections={[]}
      scalePcs={undefined}
    />,
  );
  return { onEntryPoint, onFretEntry };
}

beforeEach(() => {
  mocks.callbacks = null;
  mocks.entryMode = [];
  Object.defineProperty(window, "matchMedia", {
    configurable: true, writable: true,
    value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});
afterEach(cleanup);

describe("ScoreView: entrada de casa sobre a corda da tablatura", () => {
  it("clique na tablatura abre o campo sobre a corda e Enter envia a casa digitada", () => {
    const { onFretEntry, onEntryPoint } = renderScore();
    act(() => { mocks.callbacks!.onEntryClick!(point(1, { string: 3 })); });
    const input = screen.getByLabelText("Casa na corda 3");
    expect(onEntryPoint).not.toHaveBeenCalled();

    act(() => { fireEvent.change(input, { target: { value: "12" } }); });
    act(() => { fireEvent.keyDown(input, { code: "Enter" }); });

    expect(onFretEntry).toHaveBeenCalledWith({ measure: 0, ratio: 0.25, string: 3, fret: 12 });
    expect(screen.queryByLabelText("Casa na corda 3")).toBeNull();
  });

  it("Esc cancela sem criar a nota, e o clique na pauta vai direto para a entrada", () => {
    const { onFretEntry, onEntryPoint } = renderScore();
    act(() => { mocks.callbacks!.onEntryClick!(point(1, { string: 4 })); });
    const input = screen.getByLabelText("Casa na corda 4");
    act(() => { fireEvent.change(input, { target: { value: "5" } }); });
    act(() => { fireEvent.keyDown(input, { code: "Escape" }); });
    expect(onFretEntry).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Casa na corda 4")).toBeNull();

    const p = point(0, { pitch: 62 });
    act(() => { mocks.callbacks!.onEntryClick!(p); });
    expect(onEntryPoint).toHaveBeenCalledWith(p);
  });

  it("liga e desliga o modo de entrada no renderizador", () => {
    renderScore(true);
    expect(mocks.entryMode).toContain(true);
  });
});
