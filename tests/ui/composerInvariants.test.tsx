// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { addNote } from "../../src/core/model/edits";
import { MAX_PITCH } from "../../src/core/model/validate";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

// Selecionar uma nota exige o alphaTab; o ScoreView simulado oferece botões que fazem o mesmo.
vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));
vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: {
    onSelect: (measure: number, staff: number, additive: boolean) => void;
    onPickNote: (hit: { measure: number; offset: number; barDuration: number; pitch: number }) => void;
  }) => (
    <div>
      <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
      <button type="button" onClick={() => props.onPickNote({ measure: 0, offset: 0, barDuration: 1, pitch: 60 })}>nota dó</button>
    </div>
  )),
}));

function withNote(edit?: { string: number; fret: number }): Loaded {
  const score = createBlankScore();
  const notes = addNote(score.tracks[0]!.notes, { start: 0, duration: 480, pitch: 60, voice: 1 });
  score.tracks[0]!.notes = notes;
  return {
    name: "Estudo", result: { ok: true, score, warnings: [] }, octave: "original",
    tuning: score.tracks[0]!.tuning, capo: 0, edits: edit ? { [notes[0]!.id]: edit } : {},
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
const notes = () => (current?.result.ok ? current.result.score.tracks[0]!.notes : []);
const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const key = (init: KeyboardEventInit) => act(() => { fireEvent.keyDown(document.body, init); });
const octaveUp = () => key({ code: "ArrowUp", ctrlKey: true });
const octaveDown = () => key({ code: "ArrowDown", ctrlKey: true });
/** Alertas de recusa de edição. O de "notas fora da tablatura" é outro recurso e fica de fora. */
const alertText = () => {
  const texts = screen.queryAllByRole("alert").map((a) => a.textContent ?? "").filter((t) => !/fora da tablatura/.test(t));
  return texts.length ? texts.join(" ") : null;
};

afterEach(cleanup);

describe("Composer: invariantes da edição (item 3)", () => {
  it("recusa a segunda nota idêntica no mesmo ponto e explica o motivo", () => {
    mount({ ...withNote(), result: { ok: true, score: createBlankScore(), warnings: [] } });
    click("m1"); click("+ nota");
    expect(notes()).toHaveLength(1);

    click("+ nota");

    expect(notes()).toHaveLength(1);
    expect(alertText()).toMatch(/nota igual/);
  });

  it("o aviso de recusa some quando uma edição seguinte é aceita", () => {
    mount({ ...withNote(), result: { ok: true, score: createBlankScore(), warnings: [] } });
    click("m1"); click("+ nota"); click("+ nota");
    expect(alertText()).not.toBeNull();

    click("nota dó"); octaveUp();

    expect(alertText()).toBeNull();
  });

  it("subir a oitava repetidamente para antes de a altura passar de 127, com aviso", () => {
    mount(withNote());
    click("nota dó");

    for (let i = 0; i < 8; i++) octaveUp();

    expect(notes()[0]!.pitch).toBeLessThanOrEqual(MAX_PITCH);
    expect(notes()[0]!.pitch).toBe(120); // 60 + 5 oitavas; a sexta (132) é recusada
    expect(alertText()).toMatch(/faixa/);
  });

  it("descer a oitava repetidamente para antes de a altura ficar negativa", () => {
    mount(withNote());
    click("nota dó");

    for (let i = 0; i < 8; i++) octaveDown();

    expect(notes()[0]!.pitch).toBe(0);
    expect(alertText()).toMatch(/faixa/);
  });

  it("a posição manual acompanha a nota na mesma corda ao mudar a oitava", () => {
    // dó4 na corda 2, casa 1; uma oitava acima é a casa 13 da mesma corda
    mount(withNote({ string: 2, fret: 1 }));
    click("nota dó");

    octaveUp();

    expect(Object.values(current!.edits)).toEqual([{ string: 2, fret: 13 }]);
  });

  it("a posição manual que deixa de caber no braço é descartada junto com a mudança de oitava", () => {
    mount(withNote({ string: 2, fret: 1 }));
    click("nota dó");

    octaveUp(); octaveUp(); // casa 25: passa do último traste

    expect(current!.edits).toEqual({});
    expect(notes()[0]!.pitch).toBe(84);
  });

  it("apagar a nota também limpa a posição manual dela", () => {
    mount(withNote({ string: 2, fret: 1 }));
    click("nota dó");

    key({ code: "Delete" });

    expect(notes()).toHaveLength(0);
    expect(current!.edits).toEqual({});
  });
});
