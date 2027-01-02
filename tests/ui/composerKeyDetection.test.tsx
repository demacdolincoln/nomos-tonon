// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { addNote } from "../../src/core/model/edits";
import { keyHintFromKey } from "../../src/core/theory/harmony";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef(() => <div data-testid="score" />),
}));

function loaded(pitches: number[], hint = keyHintFromKey(0, "ionian")): Loaded {
  const score = createBlankScore();
  score.keyHint = hint;
  let notes = score.tracks[0]!.notes;
  pitches.forEach((pitch, i) => {
    notes = addNote(notes, { start: i * 480, duration: 480, pitch, voice: 1 });
  });
  score.tracks[0]!.notes = notes;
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

function mount(file: Loaded) {
  function Harness() {
    const [state, setState] = useState<Loaded | null>(file);
    current = state;
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  return render(<Harness />);
}

afterEach(cleanup);

const keySection = () => screen.getByRole("heading", { name: "Tom" }).closest("section")!;

describe("Composer: detecção de tom como sugestão (item 10.2)", () => {
  it("mostra o tom detectado primeiro e depois relativo e vizinhos, sem tocar no keyHint declarado", () => {
    const file = loaded([60, 62, 64, 65, 67, 69, 71], keyHintFromKey(2, "dorian"));
    mount(file);
    const section = keySection();
    const chips = within(section).getAllByRole("button");
    expect(chips.map((b) => b.textContent)).toEqual(["C", "A m", "G", "F"]);
    expect(chips.every((b) => b.getAttribute("aria-pressed") === "false")).toBe(true);
    expect(current!.result.ok && current!.result.score.keyHint).toEqual(keyHintFromKey(2, "dorian"));
    expect(screen.getByText(/Escala de D dórico/)).toBeTruthy();

    act(() => { fireEvent.focus(chips[0]!); });
    expect(within(section).getByText(/tom detectado/)).toBeTruthy();
  });

  it("clicar no chip detectado aplica o tom e atualiza a armadura", () => {
    mount(loaded([60, 62, 64, 65, 67, 69, 71], keyHintFromKey(2, "dorian")));
    const section = keySection();
    const c = within(section).getByRole("button", { name: "C" });
    act(() => { fireEvent.click(c); });
    expect(current!.result.ok && current!.result.score.keyHint).toEqual(keyHintFromKey(0, "ionian"));
    expect(c.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Escala de C:/)).toBeTruthy();
  });

  it("detecta menor natural pelo conteúdo e mostra o tom detectado", () => {
    const notes = [69, 72, 76, 62, 65, 69, 64, 67, 71, 69, 72, 76];
    const file = loaded(notes, keyHintFromKey(0, "ionian"));
    mount(file);
    const section = keySection();
    const chips = within(section).getAllByRole("button");
    expect(chips.map((b) => b.textContent)).toEqual(["A m", "C", "E m", "D m"]);
    expect(within(section).getByRole("button", { name: "A m" }).getAttribute("aria-pressed")).toBe("false");
    act(() => { fireEvent.focus(chips[0]!); });
    expect(within(section).getByText(/tom detectado/)).toBeTruthy();
  });

  it("sem notas mantém o tom atual e seus vizinhos como sugestões", () => {
    mount(loaded([], keyHintFromKey(2, "dorian")));
    const section = keySection();
    const chips = within(section).getAllByRole("button");
    expect(chips[0]!.textContent).toBe("D dórico");
    expect(chips[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Escala de D dórico/)).toBeTruthy();
  });
});
