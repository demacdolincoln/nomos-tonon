import { AlphaTabApi, importer, PlayerMode, Settings, synth } from "@coderline/alphatab";
import { selectionSpans } from "./selection";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NoteClick {
  measure: number;
  offset: number;
  barDuration: number;
  pitch: number;
  string?: number;
  fret?: number;
  rect?: Rect;
}

export interface RendererCallbacks {
  onMeasureClick?: (measure: number, additive: boolean) => void;
  onNoteClick?: (hit: NoteClick) => void;
  onPlayingChange?: (playing: boolean) => void;
  onRender?: () => void;
}

const rectOf = (b: { x: number; y: number; w: number; h: number }): Rect => ({ x: b.x, y: b.y, w: b.w, h: b.h });

/**
 * Cria um renderizador alphaTab (pauta + tablatura) com o próprio motor de áudio do alphaTab
 * (ADR-008): toca a partir do mesmo MusicXML exportado, com soundfont embutido no build, sem
 * depender de rede.
 */
export function createScoreRenderer(element: HTMLElement, callbacks: RendererCallbacks = {}) {
  const settings = new Settings();
  settings.player.playerMode = PlayerMode.EnabledSynthesizer;
  // a interação é nossa: clique em compasso seleciona, clique em nota edita corda/casa
  settings.player.enableSeekToClick = false;
  settings.player.enablePlaybackRangeSelection = false;
  settings.player.resetPlaybackRangeOnClick = false;
  settings.core.includeNoteBounds = true;
  // fonte e soundfont ficam na raiz do site (copiados pelo plugin vite), não ao lado do pacote JS
  settings.core.fontDirectory = `${import.meta.env.BASE_URL}font/`;
  settings.player.soundFont = `${import.meta.env.BASE_URL}soundfont/sonivox.sf3`;
  const api = new AlphaTabApi(element, settings); // perfil padrão já traz pauta + tablatura

  let selectedMeasures: number[] = [];
  let ranges: { startTick: number; endTick: number }[] = [];
  let playing = false;
  let shiftDown = false;
  let noteClicked = false;

  const emitPlaying = (next: boolean) => {
    if (next === playing) return;
    playing = next;
    callbacks.onPlayingChange?.(playing);
  };

  const refreshRanges = () => {
    const score = api.score;
    if (!score) {
      ranges = [];
      return;
    }
    const bars = score.masterBars.map((bar) => ({ start: bar.start, duration: bar.calculateDuration() }));
    ranges = selectionSpans(selectedMeasures, bars);
    api.playbackRange = ranges.length
      ? { startTick: ranges[0]!.startTick, endTick: ranges[ranges.length - 1]!.endTick }
      : null;
  };

  const onPointerDown = (event: PointerEvent) => { shiftDown = event.shiftKey; };
  element.addEventListener("pointerdown", onPointerDown, true);

  api.beatMouseDown.on((beat) => {
    const measure = beat.voice.bar.masterBar.index;
    const additive = shiftDown;
    noteClicked = false;
    // o noteMouseDown do mesmo clique chega logo depois; se chegou, não mexe na seleção
    queueMicrotask(() => {
      if (!noteClicked) callbacks.onMeasureClick?.(measure, additive);
    });
  });

  api.noteMouseDown.on((note) => {
    noteClicked = true;
    const beat = note.beat;
    const bar = beat.voice.bar.masterBar;
    const noteBounds = api.boundsLookup?.findBeat(beat)?.notes?.find((b) => b.note === note);
    callbacks.onNoteClick?.({
      measure: bar.index,
      offset: beat.playbackStart,
      barDuration: bar.calculateDuration(),
      pitch: note.realValue,
      string: Number.isFinite(note.string) ? 7 - note.string : undefined,
      fret: Number.isFinite(note.fret) ? note.fret : undefined,
      rect: noteBounds ? rectOf(noteBounds.noteHeadBounds) : undefined,
    });
  });

  api.playerStateChanged.on((args) => {
    emitPlaying(args.state === synth.PlayerState.Playing && !args.stopped);
  });

  api.playerPositionChanged.on((args) => {
    if (ranges.length <= 1 || api.playerState !== synth.PlayerState.Playing) return;
    const tick = args.currentTick;
    if (ranges.some((r) => tick >= r.startTick && tick < r.endTick)) return;
    const next = ranges.find((r) => r.startTick > tick);
    if (next && next.startTick - tick > 1) api.tickPosition = next.startTick;
  });

  api.scoreLoaded.on(() => refreshRanges());
  api.postRenderFinished.on(() => callbacks.onRender?.());

  function colors(vars: { text: string; text2: string; textMuted: string; border: string; accentBg: string }) {
    const parse = (hex: string) => {
      const n = parseInt(hex.replace("#", ""), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    };
    const Color = api.settings.display.resources.mainGlyphColor.constructor as new (r: number, g: number, b: number, a: number) => unknown;
    const color = (hex: string) => { const { r, g, b } = parse(hex); return new Color(r, g, b, 255); };
    const r = api.settings.display.resources as unknown as Record<string, unknown>;
    r.mainGlyphColor = color(vars.text);
    r.secondaryGlyphColor = color(vars.text2);
    r.scoreInfoColor = color(vars.text);
    r.staffLineColor = color(vars.border);
    r.barSeparatorColor = color(vars.border);
    r.barNumberColor = color(vars.textMuted);
    r.selectionColor = color(vars.accentBg);
    r.mainGlyphColorMuted = color(vars.textMuted);
    api.updateSettings();
    api.render();
  }

  function loadMusicXml(xml: string) {
    if (playing) stop();
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), api.settings);
    api.renderScore(score);
  }

  function playPause() {
    if (!api.score) return;
    api.playPause();
  }

  function stop() {
    api.stop();
    emitPlaying(false);
  }

  function setSpeed(speed: number) {
    api.playbackSpeed = speed;
  }

  /** Seleção em índices de compasso do modelo; também define o trecho que toca. */
  function setSelection(selected: number[]) {
    const normalize = (list: number[]) => [...new Set(list)].sort((a, b) => a - b).join(",");
    const before = normalize(selectedMeasures);
    const after = normalize(selected);
    if (before === after) return;
    selectedMeasures = [...selected];
    // redefinir o intervalo de reprodução rebobina o player, então só fazemos isso quando a seleção muda
    refreshRanges();
    stop();
  }

  function measureRects(selected: number[]) {
    const lookup = api.boundsLookup;
    if (!lookup) return [];
    return selected
      .map((i) => lookup.findMasterBarByIndex(i)?.visualBounds)
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
      .map(rectOf);
  }

  return {
    api,
    colors,
    loadMusicXml,
    playPause,
    stop,
    setSpeed,
    setSelection,
    measureRects,
    destroy: () => {
      element.removeEventListener("pointerdown", onPointerDown, true);
      api.destroy();
      emitPlaying(false);
    },
  };
}
