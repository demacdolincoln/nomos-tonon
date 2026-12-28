// @vitest-environment jsdom
import { forwardRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlankScore } from "../../src/core/model/blank";
import { defaultTuning } from "../../src/core/tuning";
import { Composer, type Loaded } from "../../src/ui/score/Composer";

// O alphaTab precisa de um navegador de verdade; aqui o ScoreView é trocado por dois botões
// que selecionam o compasso 1 ou o 2, que é tudo o que a lógica do Composer precisa dele.
vi.mock("../../src/state/preferencesStore", () => ({
  updatePreferences: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../src/ui/score/ScoreView", () => ({
  ScoreView: forwardRef((props: { onSelect: (measure: number, staff: number, additive: boolean) => void }) => (
    <div>
      <button type="button" onClick={() => props.onSelect(0, 0, false)}>m1</button>
      <button type="button" onClick={() => props.onSelect(1, 0, false)}>m2</button>
    </div>
  )),
}));

const blank = (): Loaded => ({
  name: "Nova composição",
  result: { ok: true, score: createBlankScore(), warnings: [] },
  octave: "original",
  tuning: defaultTuning(),
  capo: 0,
  edits: {},
});

let current: Loaded | null = null;
let loadFromOutside: (file: Loaded) => void = () => {};

function Harness() {
  const [file, setFile] = useState<Loaded | null>(blank());
  current = file;
  loadFromOutside = setFile;
  return <Composer file={file} onLoad={setFile} saving={{ enabled: false, toggle: () => {}, error: false }} />;
}

const noteCount = () => (current?.result.ok ? current.result.score.tracks[0]!.notes.length : -1);
const click = (text: string) => act(() => { fireEvent.click(screen.getByText(text)); });
const clickLabel = (label: string) => act(() => { fireEvent.click(screen.getByLabelText(label)); });
const key = (init: KeyboardEventInit) => act(() => { fireEvent.keyDown(document.body, init); });
const undoKey = () => key({ code: "KeyZ", ctrlKey: true });
const redoKey = () => key({ code: "KeyZ", ctrlKey: true, shiftKey: true });
const isDisabled = (label: string) => (screen.getByLabelText(label) as HTMLButtonElement).disabled;

afterEach(cleanup);

describe("Composer: desfazer e refazer (item 7.9)", () => {
  it("Ctrl+Z desfaz a nota adicionada", () => {
    render(<Harness />);
    click("m1"); click("+ nota");
    expect(noteCount()).toBe(1);

    undoKey();

    expect(noteCount()).toBe(0);
  });

  it("desfaz só a última de duas edições", () => {
    render(<Harness />);
    click("m1"); click("+ nota");
    click("m2"); click("+ nota");

    undoKey();

    expect(noteCount()).toBe(1);
  });

  it("Ctrl+Shift+Z refaz o que foi desfeito", () => {
    render(<Harness />);
    click("m1"); click("+ nota");
    undoKey();

    redoKey();

    expect(noteCount()).toBe(1);
  });

  it("os botões desfazer e refazer fazem o mesmo, e ficam desabilitados quando não há o que fazer", () => {
    render(<Harness />);
    expect(isDisabled("desfazer")).toBe(true);
    expect(isDisabled("refazer")).toBe(true);
    click("m1"); click("+ nota");
    expect(isDisabled("desfazer")).toBe(false);

    clickLabel("desfazer");
    expect(noteCount()).toBe(0);
    expect(isDisabled("refazer")).toBe(false);

    clickLabel("refazer");
    expect(noteCount()).toBe(1);
  });

  it("trocar a afinação entra no histórico", () => {
    render(<Harness />);

    act(() => { fireEvent.click(screen.getAllByLabelText("abrir painel de afinação e capo")[0]!); });
    const dialog = screen.getByRole("dialog", { name: "Afinação e capo" });
    act(() => { fireEvent.change(within(dialog).getByLabelText("Predefinição"), { target: { value: "Drop D" } }); });
    act(() => { fireEvent.click(within(dialog).getByText("Aplicar")); });
    expect(current!.tuning.name).toBe("Drop D");
    undoKey();

    expect(current!.tuning.name).toBe("Padrão");
  });

  it("um arquivo que vem de fora (novo, importado, aberto) reinicia o histórico", () => {
    render(<Harness />);
    click("m1"); click("+ nota");

    act(() => loadFromOutside(blank()));

    expect(isDisabled("desfazer")).toBe(true);
    undoKey();
    expect(noteCount()).toBe(0);
  });

  it("quebras de linha ficam fora do histórico: desfazer uma nota não as remove (ADR-010)", () => {
    render(<Harness />);
    click("m1"); click("+ nota");
    click("m2");
    key({ code: "Enter", ctrlKey: true });
    const breaks = current!.lineBreaksAfter;
    expect(breaks?.length).toBeGreaterThan(0);

    undoKey();

    expect(noteCount()).toBe(0);
    expect(current!.lineBreaksAfter).toEqual(breaks);
  });
});
