import { AlphaTabApi, importer, model, PlayerMode, Settings, synth } from "@coderline/alphatab";
import { measuresOf, selectionSpans, type SelectionItem } from "./selection";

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
  onMeasureClick?: (measure: number, staff: number, additive: boolean) => void;
  onElementClick?: (item: SelectionItem) => void;
  onNoteClick?: (hit: NoteClick) => void;
  onPlayingChange?: (playing: boolean) => void;
  onRender?: () => void;
  onPositionChange?: (tick: number) => void;
}

interface ThemeColors {
  text: string;
  text2: string;
  textMuted: string;
  border: string;
  voice1: string;
  voice2: string;
}

const rectOf = (b: { x: number; y: number; w: number; h: number }): Rect => ({ x: b.x, y: b.y, w: b.w, h: b.h });
const inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number, slack = 0) =>
  x >= b.x - slack && y >= b.y - slack && x <= b.x + b.w + slack && y <= b.y + b.h + slack;

/**
 * Cria um renderizador alphaTab (pauta + tablatura) com o próprio motor de áudio do alphaTab
 * (ADR-008): toca a partir do mesmo MusicXML exportado, com soundfont embutido no build, sem
 * depender de rede.
 */
export function createScoreRenderer(element: HTMLElement, callbacks: RendererCallbacks = {}) {
  const settings = new Settings();
  settings.player.playerMode = PlayerMode.EnabledSynthesizer;
  // a interação é nossa: clique seleciona compasso/elemento, Shift+clique alterna elementos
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
  let voice1: model.Color | null = null;
  let voice2: model.Color | null = null;

  const emitPlaying = (next: boolean) => {
    if (next === playing) return;
    playing = next;
    callbacks.onPlayingChange?.(playing);
  };

  const paintVoices = (score: model.Score | null, first: model.Color | null, second: model.Color | null) => {
    if (!score || !first || !second) return;
    for (const track of score.tracks) {
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          for (const voice of bar.voices) {
            const style = voice.style ?? new model.VoiceStyle();
            style.colors.set(model.VoiceSubElement.Glyphs, voice.index === 0 ? first : second);
            voice.style = style;
          }
        }
      }
    }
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

  type Hit =
    | { kind: "note"; item: SelectionItem; note: NoteClick }
    | { kind: "beat"; item: SelectionItem; measure: number }
    | { kind: "measure"; measure: number; staff: number };

  const hitAt = (x: number, y: number): Hit | null => {
    const lookup = api.boundsLookup;
    if (!lookup) return null;
    for (const system of lookup.staffSystems) {
      if (!inside(system.realBounds, x, y)) continue;
      const masterBar = system.bars.find((bar) => inside(bar.realBounds, x, y)) ?? system.findBarAtPos(x);
      if (!masterBar) continue;
      // primeiro as notas (cabeça na pauta ou número na tablatura)
      for (const bar of masterBar.bars) {
        for (const beatBounds of bar.beats) {
          for (const noteBounds of beatBounds.notes ?? []) {
            if (!inside(noteBounds.noteHeadBounds, x, y, 2)) continue;
            const beat = beatBounds.beat;
            const note = noteBounds.note;
            const master = beat.voice.bar.masterBar;
            return {
              kind: "note",
              item: {
                kind: "note",
                measure: master.index,
                staff: beat.voice.bar.staff.index,
                voice: beat.voice.index,
                beat: beat.index,
                note: note.index,
              },
              note: {
                measure: master.index,
                offset: beat.playbackStart,
                barDuration: master.calculateDuration(),
                pitch: note.realValue,
                string: Number.isFinite(note.string) ? 7 - note.string : undefined,
                fret: Number.isFinite(note.fret) ? note.fret : undefined,
                rect: rectOf(noteBounds.noteHeadBounds),
              },
            };
          }
        }
      }
      // depois pausas/batidas inteiras (sem exigir acerto na cabeça da nota)
      for (const bar of masterBar.bars) {
        for (const beatBounds of bar.beats) {
          if (!inside(beatBounds.visualBounds, x, y, 2)) continue;
          const beat = beatBounds.beat;
          return {
            kind: "beat",
            measure: beat.voice.bar.masterBar.index,
            item: {
              kind: "beat",
              measure: beat.voice.bar.masterBar.index,
              staff: beat.voice.bar.staff.index,
              voice: beat.voice.index,
              beat: beat.index,
            },
          };
        }
      }
      return {
        kind: "measure",
        measure: masterBar.index,
        staff: masterBar.bars.find((b) => inside(b.realBounds, x, y, 2))?.bar.staff.index ?? 0,
      };
    }
    return null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const box = element.getBoundingClientRect();
    const hit = hitAt(event.clientX - box.left, event.clientY - box.top);
    if (!hit) return;
    const additive = event.shiftKey;
    if (hit.kind === "note") {
      callbacks.onNoteClick?.(hit.note);
      if (additive) callbacks.onElementClick?.(hit.item);
    } else if (hit.kind === "beat") {
      if (additive) callbacks.onElementClick?.(hit.item);
      else callbacks.onMeasureClick?.(hit.measure, 0, false);
    } else {
      callbacks.onMeasureClick?.(hit.measure, hit.staff, additive);
    }
  };
  element.addEventListener("pointerdown", onPointerDown, true);

  api.playerStateChanged.on((args) => {
    emitPlaying(args.state === synth.PlayerState.Playing && !args.stopped);
  });

  api.playerPositionChanged.on((args) => {
    callbacks.onPositionChange?.(args.currentTick);
    if (ranges.length <= 1 || api.playerState !== synth.PlayerState.Playing) return;
    const tick = args.currentTick;
    if (ranges.some((r) => tick >= r.startTick && tick < r.endTick)) return;
    const next = ranges.find((r) => r.startTick > tick);
    if (next && next.startTick - tick > 1) api.tickPosition = next.startTick;
  });

  api.scoreLoaded.on(() => refreshRanges());
  api.postRenderFinished.on(() => callbacks.onRender?.());

  function colors(vars: ThemeColors) {
    const parse = (hex: string) => {
      const n = parseInt(hex.replace("#", ""), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    };
    const color = (hex: string) => { const { r, g, b } = parse(hex); return new model.Color(r, g, b, 255); };
    const r = api.settings.display.resources;
    r.mainGlyphColor = color(vars.text);
    r.secondaryGlyphColor = color(vars.text2);
    r.scoreInfoColor = color(vars.text);
    r.staffLineColor = color(vars.border);
    r.barSeparatorColor = color(vars.border);
    r.barNumberColor = color(vars.textMuted);
    voice1 = color(vars.voice1);
    voice2 = color(vars.voice2);
    paintVoices(api.score, voice1, voice2);
    api.updateSettings();
    api.render();
  }

  function loadMusicXml(xml: string) {
    if (playing) stop();
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), api.settings);
    paintVoices(score, voice1, voice2);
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

  /** Mapeia um tick de reprodução para a coordenada X em pixels na partitura renderizada. */
  function tickToX(tick: number): number | null {
    const score = api.score;
    const lookup = api.boundsLookup;
    if (!score || !lookup) return null;
    let acc = 0;
    for (const mb of score.masterBars) {
      const dur = mb.calculateDuration();
      if (tick >= acc && tick < acc + dur) {
        const bounds = lookup.findMasterBarByIndex(mb.index);
        return bounds?.visualBounds?.x ?? null;
      }
      acc += dur;
    }
    return null;
  }

  /** Seleção na pauta; compassos tocados vêm de todos os elementos selecionados. */
  function setSelection(selection: readonly SelectionItem[]) {
    const next = measuresOf(selection);
    const normalize = (list: number[]) => [...new Set(list)].sort((a, b) => a - b).join(",");
    if (normalize(selectedMeasures) === normalize(next)) return;
    selectedMeasures = next;
    // redefinir o intervalo de reprodução rebobina o player, então só fazemos isso quando a seleção muda
    refreshRanges();
    stop();
  }

  function selectionRects(selection: readonly SelectionItem[]) {
    const lookup = api.boundsLookup;
    if (!lookup) return [];
    const rects: Rect[] = [];
    for (const item of selection) {
      if (item.kind === "measure") {
        const masterBar = lookup.findMasterBarByIndex(item.measure);
        if (!masterBar) continue;
        const barBounds = masterBar.bars.find((b) => b.bar.staff.index === item.staff);
        if (barBounds?.visualBounds) rects.push(rectOf(barBounds.visualBounds));
        continue;
      }
      const masterBar = lookup.findMasterBarByIndex(item.measure);
      if (!masterBar) continue;
      for (const bar of masterBar.bars) {
        for (const beatBounds of bar.beats) {
          const beat = beatBounds.beat;
          if (beat.voice.bar.staff.index !== item.staff || beat.voice.index !== item.voice || beat.index !== item.beat) continue;
          if (item.kind === "beat") {
            rects.push(rectOf(beatBounds.visualBounds));
            continue;
          }
          for (const noteBounds of beatBounds.notes ?? []) {
            if (noteBounds.note.index === item.note) rects.push(rectOf(noteBounds.noteHeadBounds));
          }
        }
      }
    }
    return rects;
  }

  return {
    api,
    colors,
    loadMusicXml,
    playPause,
    stop,
    setSpeed,
    setSelection,
    selectionRects,
    tickToX,
    destroy: () => {
      element.removeEventListener("pointerdown", onPointerDown, true);
      api.destroy();
      emitPlaying(false);
    },
  };
}
