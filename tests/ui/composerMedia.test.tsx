// @vitest-environment jsdom
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import type { Note, Score } from "../../src/core/model/score";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

const calls = vi.hoisted(() => ({ playPause: 0, restart: 0, voice: "both", voices: [] as string[] }));

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: { onSelect: (measure: number, staff: number, additive: boolean) => void; voice: string }, ref) => {
    useImperativeHandle(ref, () => ({
      playPause: () => { calls.playPause++; },
      restart: () => { calls.restart++; },
    }));
    useEffect(() => {
      calls.voice = props.voice;
      calls.voices.push(props.voice);
    }, [props.voice]);
    return (
      <div data-testid="score" data-voice={props.voice}>
        <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
        <button type="button" onClick={() => props.onSelect(1, 0, false)}>m2</button>
      </div>
    );
  }),
}));

const notes: Note[] = [
  { id: "n1", start: 0, duration: 480, pitch: 52, voice: 1, string: 6, fret: 3, positionSource: "manual" },
  { id: "n2", start: 480, duration: 480, pitch: 71, voice: 2, string: 1, fret: 7, positionSource: "manual" },
  { id: "n3", start: 1920, duration: 480, pitch: 59, voice: 1, string: 2, fret: 12, positionSource: "manual" },
];

function blank(score: Score = createBlankScore()): Loaded {
  return {
    name: "Nova composição",
    result: { ok: true, score, warnings: [] },
    octave: "original",
    tuning: defaultTuning(),
    capo: 0,
    edits: {},
  };
}

function Harness({ initial }: { initial: Loaded }) {
  const [file, setFile] = useState<Loaded | null>(initial);
  return <Composer file={file} onLoad={setFile} saving={{ enabled: false, toggle: () => {}, error: false }} />;
}

const click = (label: string) => act(() => { fireEvent.click(screen.getByLabelText(label)); });
const clickText = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const key = (init: KeyboardEventInit) => act(() => { fireEvent.keyDown(document.body, init); });
const clickVoice = (label: string) => act(() => {
  fireEvent.click(within(screen.getByRole("group", { name: "voz" })).getByText(label));
});

function resetCalls() {
  calls.playPause = 0;
  calls.restart = 0;
  calls.voice = "both";
  calls.voices = [];
}

afterEach(() => {
  cleanup();
  resetCalls();
});

describe("Composer: barra de mídia e vozes (item 7.13)", () => {
  it("tem voltar ao início, tocar e a escolha voz: 1 · 2 · ambas", () => {
    render(<Harness initial={blank()} />);
    click("voltar ao início");
    click("tocar");
    expect(calls.restart).toBe(1);
    expect(calls.playPause).toBe(1);
    const group = screen.getByRole("group", { name: "voz" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["1", "2", "ambas"]);
    expect(within(group).getByText("ambas").getAttribute("aria-pressed")).toBe("true");
  });

  it("1 e 2 escolhem a voz ativa e a outra fica em estado esmaecido", () => {
    render(<Harness initial={blank()} />);
    key({ code: "Digit1" });
    expect(screen.getByTestId("score").getAttribute("data-voice")).toBe("1");
    expect(calls.voice).toBe("1");
    key({ code: "Digit2" });
    expect(screen.getByTestId("score").getAttribute("data-voice")).toBe("2");
    expect(calls.voice).toBe("2");
    clickVoice("ambas");
    expect(screen.getByTestId("score").getAttribute("data-voice")).toBe("both");
    expect(calls.voice).toBe("both");
  });

  it("os botões do grupo de voz também trocam a voz ativa", () => {
    render(<Harness initial={blank()} />);
    clickVoice("1");
    expect(calls.voice).toBe("1");
    clickVoice("2");
    expect(calls.voice).toBe("2");
  });
});

describe("Composer: faixa do braço sincronizada (item 7.13)", () => {
  it("mostra as casas e notas do compasso selecionado e troca com a seleção", () => {
    const score = createBlankScore();
    score.tracks[0]!.notes = notes;
    render(<Harness initial={blank(score)} />);
    clickText("m1");
    expect(screen.getByText(/casas 3 a 7 realçadas/)).toBeTruthy();
    const neck = screen.getByLabelText("braço sincronizado com a seleção");
    expect(within(neck).getByLabelText("corda 6, casa 3, voz 1")).toBeTruthy();
    expect(within(neck).getByLabelText("corda 1, casa 7, voz 2")).toBeTruthy();
    expect(within(neck).queryByLabelText("corda 2, casa 12, voz 1")).toBeNull();

    clickText("m2");
    expect(screen.getByText(/casas 12 a 12 realçadas/)).toBeTruthy();
    expect(within(neck).queryByLabelText("corda 6, casa 3, voz 1")).toBeNull();
    expect(within(neck).getByLabelText("corda 2, casa 12, voz 1")).toBeTruthy();

    clickText("m2");
    expect(screen.queryByText(/realçadas/)).toBeNull();
    expect(within(neck.closest("section")!).getByText(/Selecione um compasso/)).toBeTruthy();
  });
});
