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
  ScoreView: forwardRef((props: {
    onSelect: (measure: number, staff: number, additive: boolean) => void;
  }, _ref) => {
    void _ref;
    return (
      <div data-testid="score">
        <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
      </div>
    );
  }),
}));

function loaded(pitches: number[]): Loaded {
  const score = createBlankScore();
  score.keyHint = keyHintFromKey(0, "ionian");
  let notes = score.tracks[0]!.notes;
  pitches.forEach((pitch, i) => {
    notes = addNote(notes, { start: i * 120, duration: 480, pitch, voice: 1 });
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

function mount(file: Loaded) {
  function Harness() {
    const [state, setState] = useState<Loaded | null>(file);
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  return render(<Harness />);
}

const items = (label: string) =>
  within(screen.getByRole("list", { name: label })).getAllByRole("listitem");

afterEach(cleanup);

describe("Composer: acordes do compasso e próximos acordes (item 10.3)", () => {
  it("lista os acordes do compasso com pontuação, razão e numeral", () => {
    mount(loaded([60, 64, 67, 70]));
    const nextButton = screen.getByRole("button", { name: "próximos acordes" });
    expect((nextButton as HTMLButtonElement).disabled).toBe(true);
    act(() => { fireEvent.click(screen.getByText("m1")); });
    expect((nextButton as HTMLButtonElement).disabled).toBe(false);
    const rows = items("Acordes do compasso");
    expect(rows).toHaveLength(3);
    expect(rows[0]!.textContent).toContain("C");
    expect(rows[0]!.textContent).toContain("I");
    expect(rows[0]!.textContent).toContain("diatônico · cobre 75%");
    expect(rows[0]!.textContent).toContain("pontuação 0,63");
    expect(rows[0]!.textContent).not.toContain("Cmaj7");
    expect(rows[1]!.textContent).toContain("Cmaj7");
  });

  it("mostra os próximos acordes em ordem com pontuação, razão e função", () => {
    mount(loaded([60, 64, 67]));
    act(() => { fireEvent.click(screen.getByText("m1")); });
    act(() => { fireEvent.click(screen.getByRole("button", { name: "próximos acordes" })); });
    const rows = items("Próximos acordes");
    expect(rows.map((r) => r.textContent)).toEqual([
      "G dominante · pontuação 1,00 · função D",
      "Am relativo · pontuação 0,70 · função T",
      "F subdominante · pontuação 0,50 · função S",
      "Fm empréstimo modal · pontuação 0,30 · função —",
      "A♭ empréstimo modal · pontuação 0,30 · função —",
      "B♭ empréstimo modal · pontuação 0,30 · função —",
    ]);
    const legend = screen.getByText(/Próximos acordes de C:/);
    expect(legend.textContent).toContain("G (dominante, 1,00, D)");
  });

  it("aceita empréstimo modal como acorde do compasso e calcula próximos a partir dele", () => {
    mount(loaded([68, 72, 75]));
    act(() => { fireEvent.click(screen.getByText("m1")); });
    const rows = items("Acordes do compasso");
    expect(rows[0]!.textContent).toContain("A♭");
    expect(rows[0]!.textContent).toContain("empréstimo modal · cobre 100%");
    act(() => { fireEvent.click(screen.getByRole("button", { name: "próximos acordes" })); });
    const next = items("Próximos acordes");
    expect(next[0]!.textContent).toContain("G");
    expect(next[0]!.textContent).toContain("dominante");
    expect(next.some((r) => r.textContent?.includes("A♭"))).toBe(false);
  });
});
