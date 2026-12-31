// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { keyHintFromKey } from "../../src/core/theory/harmony";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";
import { fromProject, toProject } from "../../src/ui/score/savedProject";

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef(() => <div data-testid="score" />),
}));

function blank(): Loaded {
  return {
    name: "Nova composição",
    result: { ok: true, score: createBlankScore(), warnings: [] },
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

describe("Composer: tom e modo grego (item 7.10)", () => {
  it("escolhe um modo grego, grava no keyHint e mantém ao recarregar o projeto", () => {
    const first = mount(blank());
    const input = screen.getByLabelText("outro tom");
    act(() => { fireEvent.change(input, { target: { value: "Ré dórico" } }); });
    act(() => { fireEvent.keyDown(input, { code: "Enter" }); });

    expect(current!.result.ok && current!.result.score.keyHint).toEqual(keyHintFromKey(2, "dorian"));
    expect(screen.getByRole("button", { name: "D dórico" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Escala de D dórico: D, E, F, G, A, B, C/)).toBeTruthy();

    const restored = fromProject(toProject(current!));
    first.unmount();
    mount(restored);
    expect(restored.result.ok && restored.result.score.keyHint).toEqual({
      fifths: 0, minor: true, mode: "dorian",
    });
    expect(screen.getByRole("button", { name: "D dórico" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Escala de D dórico: D, E, F, G, A, B, C/)).toBeTruthy();
  });

  it("keyHint antigo sem modo continua lido como relativo menor", () => {
    const file = blank();
    if (file.result.ok) file.result.score.keyHint = { fifths: 0, minor: true };
    mount(file);
    expect(screen.getByRole("button", { name: "A m" }).getAttribute("aria-pressed")).toBe("true");
    const tom = screen.getByRole("heading", { name: "Tom" }).closest("section")!;
    expect(within(tom).getByText(/3 bemóis|nenhum acidente/)).toBeTruthy();
  });
});
