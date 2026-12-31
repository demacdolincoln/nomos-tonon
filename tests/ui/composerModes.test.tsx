// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import type { Note } from "../../src/core/model/score";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: {
    entryMode: boolean;
    onSelect: (measure: number, staff: number, additive: boolean) => void;
    onPickNote: (hit: { measure: number; offset: number; barDuration: number; pitch: number }) => void;
    onFretEntry: (entry: { measure: number; ratio: number; string: number; fret: number }) => void;
  }, _ref) => {
    void _ref;
    return (
      <div data-testid="score" data-entry={String(props.entryMode)}>
        <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
        <button type="button" onClick={() => props.onSelect(1, 0, true)}>m2+</button>
        <button type="button" onClick={() => props.onSelect(2, 0, false)}>m3</button>
        <button type="button" onClick={() => props.onPickNote({ measure: 0, offset: 480, barDuration: 1920, pitch: 64 })}>nota b</button>
        <button type="button" onClick={() => props.onFretEntry({ measure: 0, ratio: 0.25, string: 5, fret: 3 })}>casa 3 corda 5</button>
      </div>
    );
  }),
}));

const initialNotes: Note[] = [
  { id: "a", start: 0, duration: 480, pitch: 60, voice: 1, string: 2, fret: 1, positionSource: "manual" },
  { id: "b", start: 480, duration: 480, pitch: 64, voice: 1, string: 2, fret: 5, positionSource: "manual" },
  { id: "c", start: 1920, duration: 480, pitch: 55, voice: 1, string: 3, fret: 0, positionSource: "manual" },
  { id: "d", start: 3840, duration: 480, pitch: 40, voice: 1, string: 6, fret: 0, positionSource: "manual" },
];

function file(): Loaded {
  const score = createBlankScore();
  score.tracks[0]!.notes = initialNotes.map((n) => ({ ...n }));
  return {
    name: "Estudo",
    result: { ok: true, score, warnings: [] },
    octave: "original",
    tuning: defaultTuning(),
    capo: 0,
    edits: {
      a: { string: 2, fret: 1 },
      b: { string: 2, fret: 5 },
      c: { string: 3, fret: 0 },
      d: { string: 6, fret: 0 },
    },
  };
}

let current: Loaded | null = null;
function mount() {
  const start = file();
  function Harness() {
    const [state, setState] = useState<Loaded | null>(start);
    current = state;
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  render(<Harness />);
}

const notes = () => (current?.result.ok ? current.result.score.tracks[0]!.notes : []);
const byId = (id: string) => notes().find((n) => n.id === id)!;
const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const clickLabel = (label: string) => act(() => { fireEvent.click(screen.getByLabelText(label)); });
const mode = (name: string) => act(() => {
  fireEvent.click(within(screen.getByRole("group", { name: "modo" })).getByText(name));
});

afterEach(cleanup);

describe("Composer: modo de seleção × modo de edição", () => {
  it("abre no modo de seleção e aplica a oitava global aos compassos selecionados", () => {
    mount();
    const group = screen.getByRole("group", { name: "modo" });
    expect(within(group).getByText("seleção").getAttribute("aria-pressed")).toBe("true");
    expect(within(group).getByText("edição").getAttribute("aria-pressed")).toBe("false");

    click("m1");
    click("m2+");
    clickLabel("subir oitava dos compassos selecionados");

    expect(byId("a").pitch).toBe(72);
    expect(byId("b").pitch).toBe(76);
    expect(byId("c").pitch).toBe(67);
    expect(byId("d").pitch).toBe(40);
    expect(current!.edits.a).toEqual({ string: 2, fret: 13 });
    expect(current!.edits.b).toEqual({ string: 2, fret: 17 });
    expect(current!.edits.c).toEqual({ string: 3, fret: 12 });
    expect(current!.edits.d).toEqual({ string: 6, fret: 0 });
  });

  it("Ctrl+↑ e Ctrl+↓ no modo de seleção também valem para os compassos selecionados", () => {
    mount();
    click("m2+"); // a nota c está no compasso 2 (índice 1)
    act(() => { fireEvent.keyDown(document.body, { code: "ArrowUp", ctrlKey: true }); });
    expect(byId("c").pitch).toBe(67);
    expect(byId("a").pitch).toBe(60);

    act(() => { fireEvent.keyDown(document.body, { code: "ArrowDown", ctrlKey: true }); });
    expect(byId("c").pitch).toBe(55);
  });

  it("no modo de edição, figura e altura valem só para a nota escolhida individualmente", () => {
    mount();
    mode("edição");
    expect(screen.getByTestId("score").getAttribute("data-entry")).toBe("true");

    click("nota b");
    act(() => { fireEvent.click(within(screen.getByRole("group", { name: "figura da nota" })).getByText("colcheia")); });
    expect(byId("b").duration).toBe(240);
    expect(byId("a").duration).toBe(480);

    click("nota b");
    clickLabel("subir meio tom");
    expect(byId("b").pitch).toBe(65);
    expect(byId("a").pitch).toBe(60);
    expect(current!.edits.b).toEqual({ string: 2, fret: 6 });
    expect(current!.edits.a).toEqual({ string: 2, fret: 1 });
  });

  it("só o modo de edição adiciona nota pela corda da tablatura", () => {
    mount();
    click("casa 3 corda 5");
    expect(notes()).toHaveLength(4);

    mode("edição");
    click("casa 3 corda 5");
    expect(notes()).toHaveLength(5);
  });
});
