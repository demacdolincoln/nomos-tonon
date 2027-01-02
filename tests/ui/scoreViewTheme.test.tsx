// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScoreView } from "../../src/ui/score/ScoreView";

const mocks = vi.hoisted(() => ({
  colors: vi.fn(),
  loadMusicXml: vi.fn(),
  setSpeed: vi.fn(),
  setVoice: vi.fn(),
  setEntryMode: vi.fn(),
  setSelection: vi.fn(),
  setLineBreaks: vi.fn(),
  state: {
    value: { scoreBackground: null as "light" | "paper" | "dark" | null },
    set: vi.fn(),
  },
  media: {
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  },
}));

vi.mock("../../src/services/render/scoreRenderer", () => ({
  createScoreRenderer: () => ({
    colors: mocks.colors,
    loadMusicXml: mocks.loadMusicXml,
    setSpeed: mocks.setSpeed,
    setVoice: mocks.setVoice,
    setEntryMode: mocks.setEntryMode,
    setSelection: mocks.setSelection,
    setLineBreaks: mocks.setLineBreaks,
    selectionRects: () => [],
    getMeasureRect: () => null,
    getOutOfScaleNoteRects: () => [],
    getOutOfTabNoteRects: () => [],
    playPause: vi.fn(),
    restart: vi.fn(),
    destroy: vi.fn(),
  }),
}));

vi.mock("../../src/state", () => ({
  useStore: () => ({ value: mocks.state.value, set: mocks.state.set, remove: vi.fn() }),
}));

function renderScore() {
  return render(
    <ScoreView
      xml="<score-partwise/>"
      selection={[]}
      speed={1}
      voice="both"
      pickedNote={null}
      onSelect={() => {}}
      onSelectSection={() => {}}
      onSelectElement={() => {}}
      onPickNote={() => {}}
      entryMode={false}
      onEntryPoint={() => {}}
      onFretEntry={() => {}}
      onPlayingChange={() => {}}
      lineBreaksAfter={[]}
      measureCount={1}
      sections={[]}
      scalePcs={undefined}
    />,
  );
}

const card = (container: HTMLElement) => container.querySelector("section") as HTMLElement;

beforeEach(() => {
  document.documentElement.removeAttribute("data-theme");
  mocks.state.value = { scoreBackground: null };
  mocks.media.matches = false;
  mocks.colors.mockClear();
  mocks.loadMusicXml.mockClear();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => mocks.media),
  });
});

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-theme");
});

describe("ScoreView: tema × fundo × cores do alphaTab (item 6.4)", () => {
  it("no tema claro (sistema) usa o fundo claro e aplica as cores do cartão", () => {
    const { container } = renderScore();

    expect(card(container).dataset.scoreBg).toBe("light");
    expect(mocks.colors).toHaveBeenCalled();
  });

  it("no tema escuro do sistema usa o fundo papel", () => {
    mocks.media.matches = true;

    const { container } = renderScore();

    expect(card(container).dataset.scoreBg).toBe("paper");
  });

  it("reage à troca do tema manual na raiz e recarrega as cores, sem trocar a escolha manual de fundo", async () => {
    const { container } = renderScore();
    expect(card(container).dataset.scoreBg).toBe("light");
    const before = mocks.colors.mock.calls.length;

    await act(async () => {
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await waitFor(() => expect(card(container).dataset.scoreBg).toBe("paper"));
    expect(mocks.colors.mock.calls.length).toBeGreaterThan(before);

    mocks.state.value = { scoreBackground: "dark" };
    cleanup();
    renderScore();
    const manualCard = card(document.body);
    expect(manualCard.dataset.scoreBg).toBe("dark");
    const callsBeforeTheme = mocks.colors.mock.calls.length;

    await act(async () => {
      document.documentElement.setAttribute("data-theme", "light");
    });
    await waitFor(() => expect(card(document.body).dataset.scoreBg).toBe("dark"));
    expect(mocks.colors.mock.calls.length).toBeGreaterThan(callsBeforeTheme);
  });
});
