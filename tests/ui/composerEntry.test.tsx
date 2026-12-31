// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { addNote } from "../../src/core/model/edits";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

interface MockPoint {
  measure: number; staff: number; ratio: number; pitch?: number; string?: number;
  rect: { x: number; y: number; w: number; h: number };
  click: { x: number; y: number };
}

vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: {
    entryMode: boolean;
    onSelect: (measure: number, staff: number, additive: boolean) => void;
    onPickNote: (hit: { measure: number; offset: number; barDuration: number; pitch: number }) => void;
    onEntryPoint: (point: MockPoint) => void;
    onFretEntry: (entry: { measure: number; ratio: number; string: number; fret: number }) => void;
  }, _ref) => {
    void _ref;
    return (
    <div data-testid="score" data-entry={String(props.entryMode)}>
      <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
      <button type="button" onClick={() => props.onSelect(1, 0, false)}>m2</button>
      <button type="button" onClick={() => props.onPickNote({ measure: 0, offset: 0, barDuration: 1, pitch: 60 })}>nota dó</button>
      <button type="button" onClick={() => props.onEntryPoint({
        measure: 0, staff: 0, ratio: 0.5, pitch: 62,
        rect: { x: 0, y: 0, w: 100, h: 40 }, click: { x: 50, y: 20 },
      })}>pauta ré</button>
      <button type="button" onClick={() => props.onFretEntry({ measure: 0, ratio: 0.25, string: 2, fret: 3 })}>casa 3 corda 2</button>
      <button type="button" onClick={() => props.onFretEntry({ measure: 0, ratio: 0.25, string: 2, fret: 99 })}>casa inválida</button>
    </div>
    );
  }),
}));

function blank(capo = 0): Loaded {
  const score = createBlankScore();
  return {
    name: "Nova composição",
    result: { ok: true, score, warnings: [] },
    octave: "original", tuning: defaultTuning(), capo, edits: {},
  };
}

function withNote(): Loaded {
  const score = createBlankScore();
  const notes = addNote(score.tracks[0]!.notes, { start: 0, duration: 480, pitch: 60, voice: 1 });
  score.tracks[0]!.notes = notes;
  return {
    name: "Estudo", result: { ok: true, score, warnings: [] },
    octave: "original", tuning: defaultTuning(), capo: 0,
    edits: { [notes[0]!.id]: { string: 2, fret: 1 } },
  };
}

let current: Loaded | null = null;
function mount(file: Loaded) {
  function Harness() {
    const [state, setState] = useState<Loaded | null>(file);
    current = state;
    return <Composer file={state} onLoad={setState} saving={{ enabled: false, toggle: () => {}, error: false }} />;
  }
  render(<Harness />);
}

const scoreNotes = () => (current?.result.ok ? current.result.score.tracks[0]!.notes : []);
const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const clickLabel = (label: string) => act(() => { fireEvent.click(screen.getByLabelText(label)); });
const editMode = () => act(() => {
  fireEvent.click(within(screen.getByRole("group", { name: "modo" })).getByText("edição"));
});
const key = (init: KeyboardEventInit) => act(() => { fireEvent.keyDown(document.body, init); });
const group = (name: string) => screen.getByRole("group", { name });

afterEach(cleanup);

describe("Composer: entrada de notas (item 7.6 e dívida 14.4)", () => {
  it("entra pela pauta com altura, figura e voz escolhidas e deixa a sugestão escolher a posição", () => {
    mount(blank());
    editMode();
    act(() => { fireEvent.click(within(group("voz da nota")).getByText("2")); });
    act(() => { fireEvent.click(within(group("figura da entrada")).getByText("colcheia")); });

    click("pauta ré");

    expect(scoreNotes()).toHaveLength(1);
    const note = scoreNotes()[0]!;
    expect(note.pitch).toBe(62);
    expect(note.start).toBe(960); // meio do compasso 1
    expect(note.duration).toBe(240);
    expect(note.voice).toBe(2);
    expect(note.positionSource).toBeUndefined();
    expect(note.string).toBeUndefined();
    expect(screen.queryByText(/fora da tablatura/)).toBeNull();
  });

  it("a tecla 2 também escolhe a voz das próximas notas", () => {
    mount(blank());
    key({ code: "Digit2" });
    editMode();

    click("pauta ré");

    expect(scoreNotes()[0]!.voice).toBe(2);
  });

  it("entra pela tablatura com a casa digitada: posição manual e altura com capo", () => {
    mount(blank(2));
    editMode();

    click("casa 3 corda 2");

    expect(scoreNotes()).toHaveLength(1);
    const note = scoreNotes()[0]!;
    // corda 2 aberta = Si3 (59), capo 2 + casa 3 = 64
    expect(note.pitch).toBe(64);
    expect(note.start).toBe(480); // 1/4 do compasso 1
    expect(note.duration).toBe(480);
    expect(note.voice).toBe(1);
    expect(current!.edits[note.id]).toEqual({ string: 2, fret: 3 });
  });

  it("recusa casa fora do braço com aviso e não cria nota", () => {
    mount(blank());
    editMode();

    click("casa inválida");

    expect(scoreNotes()).toHaveLength(0);
    expect(screen.getByRole("alert").textContent).toMatch(/Casa inválida/);
  });

  it("edita a altura em semitons adaptando a posição manual e a duração por figura", () => {
    mount(withNote());
    click("nota dó");

    clickLabel("subir meio tom");

    expect(scoreNotes()[0]!.pitch).toBe(61);
    expect(Object.values(current!.edits)).toEqual([{ string: 2, fret: 2 }]);

    clickLabel("descer meio tom");
    expect(scoreNotes()[0]!.pitch).toBe(60);
    expect(Object.values(current!.edits)).toEqual([{ string: 2, fret: 1 }]);

    act(() => { fireEvent.click(within(group("figura da nota")).getByText("colcheia")); });
    expect(scoreNotes()[0]!.duration).toBe(240);
  });

  it("“+ nota” cria a nota sem posição manual e ela aparece na tablatura pela sugestão (dívida 14.4)", () => {
    mount(blank());
    click("m1");

    click("+ nota");

    expect(scoreNotes()).toHaveLength(1);
    expect(scoreNotes()[0]!.positionSource).toBeUndefined();
    expect(scoreNotes()[0]!.string).toBeUndefined();
    expect(screen.queryByText(/fora da tablatura/)).toBeNull();
  });
});
