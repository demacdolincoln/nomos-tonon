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
    lineBreaksAfter: number[];
    onSelect: (measure: number, staff: number, additive: boolean) => void;
  }, _ref) => {
    void _ref;
    return (
      <div data-testid="score" data-breaks={props.lineBreaksAfter.join(",")}>
        <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
        <button type="button" onClick={() => props.onSelect(1, 0, true)}>m2+</button>
        <button type="button" onClick={() => props.onSelect(2, 0, false)}>m3</button>
      </div>
    );
  }),
}));

const notes: Note[] = [
  { id: "a", start: 0, duration: 480, pitch: 60, voice: 1, string: 2, fret: 1, positionSource: "manual" },
  { id: "c", start: 3840, duration: 480, pitch: 55, voice: 1, string: 3, fret: 0, positionSource: "manual" },
];

function file(): Loaded {
  const score = createBlankScore();
  score.tracks[0]!.notes = notes.map((n) => ({ ...n }));
  return {
    name: "Estudo",
    result: { ok: true, score, warnings: [] },
    octave: "original",
    tuning: defaultTuning(),
    capo: 0,
    edits: {},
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

const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const selectionBar = () => screen.getByRole("group", { name: "ações da seleção" });
const lineBreakButton = () =>
  within(selectionBar()).getByLabelText("quebra de linha após o compasso selecionado");

afterEach(cleanup);

describe("Composer: faixa de seleção e quebra de linha (item 7.8)", () => {
  it("mantém a faixa visível no modo de seleção, com as ações inativas sem seleção", () => {
    mount();
    expect(selectionBar()).toBeTruthy();
    expect((lineBreakButton() as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("subir oitava dos compassos selecionados") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("descer oitava dos compassos selecionados") as HTMLButtonElement).disabled).toBe(true);
  });

  it("alterna a quebra de linha após o único compasso selecionado e reflete no estado e na partitura", () => {
    mount();
    click("m2+");
    const button = lineBreakButton() as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(button.getAttribute("aria-pressed")).toBe("false");

    act(() => { fireEvent.click(button); });
    expect(current!.lineBreaksAfter).toEqual([1]);
    expect(screen.getByTestId("score").getAttribute("data-breaks")).toBe("1");
    expect(lineBreakButton().getAttribute("aria-pressed")).toBe("true");

    act(() => { fireEvent.click(lineBreakButton()); });
    expect(current!.lineBreaksAfter).toEqual([]);
    expect(screen.getByTestId("score").getAttribute("data-breaks")).toBe("");
  });

  it("desativa a quebra de linha com vários compassos selecionados, mas mantém a oitava global", () => {
    mount();
    click("m1");
    click("m2+");
    expect((lineBreakButton() as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("subir oitava dos compassos selecionados") as HTMLButtonElement).disabled).toBe(false);
    expect(current!.lineBreaksAfter ?? []).toEqual([]);
  });
});
