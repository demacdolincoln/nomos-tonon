// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ComposerCircle, type MeasureView } from "../../src/ui/score/ComposerCircle";

const baseProps = {
  tonic: 0,
  mode: "ionian" as const,
  view: "quintas" as const,
  onView: () => {},
  chord: null,
  extra: null,
  onKeyChange: () => {},
  onChord: () => {},
  onExtra: () => {},
  progression: null,
  next: null,
  nextActive: false,
  canNext: false,
  onToggleNext: () => {},
};

const measure: MeasureView = {
  chordIndex: 0,
  notes: [{ pc: 0, count: 1, voices: [1], inScale: true }],
};

afterEach(cleanup);

describe("ComposerCircle: compasso selecionado (item 7.11)", () => {
  it("mantém os nós do círculo de quintas e sobrepõe as notas do compasso", () => {
    render(<ComposerCircle {...baseProps} measure={measure} />);
    const circle = screen.getByLabelText("círculo de quintas");
    expect(within(circle).getByRole("button", { name: "G V" })).toBeTruthy();
    expect(within(circle).getAllByRole("button")).toHaveLength(24);
    expect(within(circle).getAllByText("C").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Acorde do compasso: C\./)).toBeTruthy();
  });

  it("mantém os nós da vista de acordes e sobrepõe as notas", () => {
    render(<ComposerCircle {...baseProps} view="acordes" measure={measure} />);
    const circle = screen.getByLabelText("círculo de acordes");
    expect(within(circle).getByRole("button", { name: "C I" })).toBeTruthy();
    expect(within(circle).getAllByText("C").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Acorde do compasso: C\./)).toBeTruthy();
  });
});
