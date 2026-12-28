// @vitest-environment jsdom
import { forwardRef } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: { speed: number }) => (
    <div data-testid="score" data-speed={props.speed} />
  )),
}));

function blank(bpm = 90): Loaded {
  return {
    name: "Nova composição",
    result: { ok: true, score: createBlankScore({ bpm }), warnings: [] },
    octave: "original",
    tuning: defaultTuning(),
    capo: 0,
    edits: {},
  };
}

afterEach(cleanup);

describe("Composer: andamento contínuo ao vivo (item 9.2)", () => {
  it("exibe o BPM da peça e converte o controle contínuo em velocidade de reprodução", () => {
    render(<Composer file={blank(120)} onLoad={() => {}} saving={{ enabled: false, toggle: () => {}, error: false }} />);
    const slider = screen.getByLabelText("andamento da reprodução em BPM") as HTMLInputElement;
    expect(slider.value).toBe("120");
    expect(screen.getByText("120 BPM")).toBeTruthy();
    expect(Number(screen.getByTestId("score").getAttribute("data-speed"))).toBeCloseTo(1);

    act(() => { fireEvent.change(slider, { target: { value: "90" } }); });
    expect(slider.value).toBe("90");
    expect(screen.getByText("90 BPM")).toBeTruthy();
    expect(Number(screen.getByTestId("score").getAttribute("data-speed"))).toBeCloseTo(0.75);
  });

  it("mantém os atalhos de velocidade e desativa o preset quando o BPM é contínuo", () => {
    render(<Composer file={blank()} onLoad={() => {}} saving={{ enabled: false, toggle: () => {}, error: false }} />);
    const presets = screen.getByRole("group", { name: "velocidade" });
    act(() => { fireEvent.click(within(presets).getByText("100%")); });
    expect(Number(screen.getByTestId("score").getAttribute("data-speed"))).toBeCloseTo(1);

    act(() => { fireEvent.click(within(presets).getByText("50%")); });
    expect((screen.getByLabelText("andamento da reprodução em BPM") as HTMLInputElement).value).toBe("45");
    expect(screen.getByText("45 BPM")).toBeTruthy();
    expect(Number(screen.getByTestId("score").getAttribute("data-speed"))).toBeCloseTo(0.5);

    const slider = screen.getByLabelText("andamento da reprodução em BPM") as HTMLInputElement;
    act(() => { fireEvent.change(slider, { target: { value: "180" } }); });
    expect(screen.getByText("180 BPM")).toBeTruthy();
    expect(Number(screen.getByTestId("score").getAttribute("data-speed"))).toBeCloseTo(2);
    for (const label of ["50%", "75%", "100%"]) {
      expect(within(presets).getByText(label).getAttribute("aria-pressed")).toBe("false");
    }
  });
});
