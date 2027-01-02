// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import type { SectionLabel } from "../../src/core/model/score";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: {
    sections: SectionLabel[];
    onSelect: (measure: number, staff: number, additive: boolean) => void;
    onSelectSection: (section: SectionLabel, additive: boolean) => void;
  }, _ref) => {
    void _ref;
    return (
      <div data-testid="score">
        <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
        <button type="button" onClick={() => props.onSelect(1, 0, false)}>m2</button>
        <button type="button" onClick={() => props.onSelect(2, 0, false)}>m3</button>
        <button type="button" onClick={() => props.onSelect(2, 0, true)}>m3+</button>
        <button type="button" onClick={() => props.onSelect(3, 0, false)}>m4</button>
        {props.sections.map((section, i) => (
          <span key={i}>
            <button type="button" onClick={() => props.onSelectSection(section, false)}>{`rótulo ${i}`}</button>
            <button type="button" onClick={() => props.onSelectSection(section, true)}>{`rótulo+ ${i}`}</button>
          </span>
        ))}
      </div>
    );
  }),
}));

let current: Loaded | null = null;
function mount(sections: SectionLabel[] = []) {
  const start = createBlankScore();
  start.sections = sections;
  const initial: Loaded = {
    name: "Estudo",
    result: { ok: true, score: start, warnings: [] },
    octave: "original",
    tuning: defaultTuning(),
    capo: 0,
    edits: {},
  };
  function Harness() {
    const [state, setState] = useState<Loaded | null>(initial);
    current = state;
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  render(<Harness />);
}

const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const key = (init: KeyboardEventInit) => act(() => { fireEvent.keyDown(document.body, init); });
const selectionBar = () => screen.getByRole("group", { name: "ações da seleção" });
const labelButton = () => within(selectionBar()).getByLabelText("editar rótulo dos compassos selecionados");
const sections = () => (current?.result.ok ? current.result.score.sections : []);

afterEach(cleanup);

describe("Composer: rótulos de seção (item 7.7)", () => {
  it("o botão de rótulo fica inativo sem seleção e abre o campo para o trecho selecionado", () => {
    mount();
    expect((labelButton() as HTMLButtonElement).disabled).toBe(true);

    click("m1");
    expect((labelButton() as HTMLButtonElement).disabled).toBe(false);
    click("m3+");
    act(() => { fireEvent.click(labelButton()); });

    const input = screen.getByLabelText("Rótulo dos compassos 1 a 3");
    act(() => { fireEvent.change(input, { target: { value: "Verso" } }); });
    act(() => { fireEvent.keyDown(input, { code: "Enter" }); });

    expect(sections()).toEqual([{ startMeasure: 0, endMeasure: 2, text: "Verso" }]);
    expect(screen.queryByLabelText("Rótulo dos compassos 1 a 3")).toBeNull();
  });

  it("R edita o rótulo existente que contém o compasso e texto vazio remove", () => {
    mount([{ startMeasure: 0, endMeasure: 1, text: "A" }]);
    click("m1");
    key({ code: "KeyR" });

    const input = screen.getByLabelText("Rótulo dos compassos 1 a 2");
    expect((input as HTMLInputElement).value).toBe("A");
    act(() => { fireEvent.change(input, { target: { value: "" } }); });
    act(() => { fireEvent.keyDown(input, { code: "Enter" }); });

    expect(sections()).toEqual([]);
  });

  it("clicar no rótulo seleciona seus compassos; com Shift inclui os de mesmo nome", () => {
    mount([
      { startMeasure: 0, endMeasure: 1, text: "A" },
      { startMeasure: 2, endMeasure: 2, text: "B" },
      { startMeasure: 3, endMeasure: 4, text: "A" },
    ]);

    click("rótulo 0");
    expect(within(selectionBar()).getByText("Seleção: compassos 1, 2.")).toBeTruthy();
    click("rótulo+ 0");
    expect(within(selectionBar()).getByText("Seleção: compassos 1, 2, 4, 5.")).toBeTruthy();
  });
});
