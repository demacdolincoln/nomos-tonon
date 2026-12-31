import { AlphaTabApi, importer, model, PlayerMode, Settings, synth } from "@coderline/alphatab";
import { configureNotation } from "./notation";
import { barRatioAtX, pitchAtStaffY, tabStringAtY } from "./entry";
import { outOfTabKey, outOfTabKeys } from "./outOfTab";
import { pointerIntent } from "./pointer";
import { activeIdsAt, measureAtTick, voiceIsAudible, type PlaybackVoice } from "./playback";
import { measuresOf, selectionKey, selectionSpans, type SelectionItem } from "./selection";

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

export interface EntryPoint {
  measure: number;
  /** 0 = pauta (notação), 1 = tablatura. */
  staff: number;
  /** Fração do compasso [0, 1) correspondente ao x clicado. */
  ratio: number;
  /** Retângulo da linha clicada (pauta ou tablatura). */
  rect: Rect;
  /** Coordenadas do clique no palco (para posicionar a entrada de casa). */
  click: { x: number; y: number };
  /** Altura MIDI sugerida pelo y na pauta. */
  pitch?: number;
  /** Corda (1 = aguda) sugerida pelo y na tablatura. */
  string?: number;
}

export interface PlaybackHighlight {
  /** Compasso em execução (índice no modelo). */
  measure: number;
  /** Retângulo da linha da pauta (não do sistema inteiro) do compasso em execução. */
  measureRect: Rect | null;
  /** Retângulos das cabeças/números das notas ativas, na pauta e na tablatura. */
  notes: Rect[];
}

export interface RendererCallbacks {
  onMeasureClick?: (measure: number, staff: number, additive: boolean) => void;
  onElementClick?: (item: SelectionItem) => void;
  onNoteClick?: (hit: NoteClick) => void;
  onEntryClick?: (point: EntryPoint) => void;
  onPlayingChange?: (playing: boolean) => void;
  onPlaybackChange?: (highlight: PlaybackHighlight | null) => void;
  onRender?: () => void;
}

interface ThemeColors {
  text: string;
  text2: string;
  textMuted: string;
  border: string;
  voice1: string;
  voice2: string;
  warn: string;
}

export interface SelectionRect { key: string; rect: Rect; }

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
  // o destaque de reprodução é nosso (compasso em execução e notas ativas na sobreposição)
  settings.player.enableCursor = false;
  settings.player.enableElementHighlighting = false;
  settings.core.includeNoteBounds = true;
  // o texto do rótulo de seção é o marcador nativo; a sobreposição desenha só o colchete
  configureNotation(settings);
  // fonte e soundfont ficam na raiz do site (copiados pelo plugin vite), não ao lado do pacote JS
  settings.core.fontDirectory = `${import.meta.env.BASE_URL}font/`;
  settings.player.soundFont = `${import.meta.env.BASE_URL}soundfont/sonivox.sf3`;
  const api = new AlphaTabApi(element, settings); // perfil padrão já traz pauta + tablatura

  let selectedMeasures: number[] = [];
  let ranges: { startTick: number; endTick: number }[] = [];
  let playing = false;
  let voice1: model.Color | null = null;
  let voice2: model.Color | null = null;
  let mutedColor: model.Color | null = null;
  let warnColor: model.Color | null = null;
  let outOfTab = new Set<string>();
  let activeVoice: PlaybackVoice = "both";
  let entryMode = false;
  let voicePlaybackDirty = false;
  let playbackKey = "";
  /** Quebras já aplicadas ao modelo do alphaTab (índices "antes do compasso"), para não renderizar à toa. */
  let appliedBreaks = "";

  const clearPlayback = () => {
    if (!playbackKey) return;
    playbackKey = "";
    callbacks.onPlaybackChange?.(null);
  };

  const emitPlaying = (next: boolean) => {
    if (!next) clearPlayback();
    if (next === playing) return;
    playing = next;
    callbacks.onPlayingChange?.(playing);
  };

  const playbackAt = (tick: number): PlaybackHighlight | null => {
    const score = api.score;
    const lookup = api.boundsLookup;
    if (!score || !lookup) return null;
    const bars = score.masterBars.map((bar) => ({ start: bar.start, duration: bar.calculateDuration() }));
    const measure = measureAtTick(bars, tick);
    if (measure === null) return null;
    const masterBar = lookup.findMasterBarByIndex(measure);
    if (!masterBar) return null;
    // o fundo cobre só a linha da pauta (não o sistema inteiro); as notas ativas valem nas duas linhas
    const staffBar = masterBar.bars.find((bar) => bar.bar.staff.index === 0) ?? masterBar.bars[0];
    const measureRect = staffBar?.visualBounds ? rectOf(staffBar.visualBounds) : null;
    const beats = masterBar.bars
      .flatMap((bar) => bar.beats)
      .filter((bounds) => voiceIsAudible(activeVoice, bounds.beat.voice.index));
    const active = new Set(activeIdsAt(beats.map((bounds) => ({
      id: bounds.beat.id,
      start: bounds.beat.absolutePlaybackStart,
      duration: bounds.beat.playbackDuration,
    })), tick));
    const notes: Rect[] = [];
    if (active.size > 0) {
      for (const bounds of beats) {
        if (!active.has(bounds.beat.id)) continue;
        for (const note of bounds.notes ?? []) {
          // nota fora da tablatura não soa: não recebe anel de nota ativa
          if (outOfTab.has(outOfTabKey(masterBar.index, bounds.beat.voice.index, bounds.beat.index, note.note.realValue))) continue;
          const rect = rectOf(note.noteHeadBounds);
          // cabeças sem caixa visível (ex.: notas ocultas) não geram anel
          if (rect.w > 0 && rect.h > 0) notes.push(rect);
        }
      }
    }
    return { measure, measureRect, notes };
  };

  const updatePlayback = (tick: number) => {
    if (!playing || api.playerState !== synth.PlayerState.Playing) return;
    const highlight = playbackAt(tick);
    const key = highlight
      ? `${highlight.measure}:${highlight.notes.map((rect) => `${rect.x},${rect.y},${rect.w},${rect.h}`).join(";")}`
      : "";
    if (key === playbackKey) return;
    playbackKey = key;
    callbacks.onPlaybackChange?.(highlight);
  };

  const paintOutOfTab = (score: model.Score | null, keys: ReadonlySet<string>, color: model.Color | null) => {
    if (!score || !color || keys.size === 0) return;
    for (const track of score.tracks) {
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          for (const voice of bar.voices) {
            for (const beat of voice.beats) {
              for (const note of beat.notes) {
                if (!keys.has(outOfTabKey(bar.masterBar.index, voice.index, beat.index, note.realValue))) continue;
                const style = note.style ?? new model.NoteStyle();
                style.colors.set(model.NoteSubElement.StandardNotationNoteHead, color);
                style.colors.set(model.NoteSubElement.StandardNotationAccidentals, color);
                note.style = style;
              }
            }
          }
        }
      }
    }
  };

  const paintVoices = (
    score: model.Score | null,
    first: model.Color | null,
    second: model.Color | null,
    muted: model.Color | null,
  ) => {
    if (!score || !first || !second) return;
    for (const track of score.tracks) {
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          for (const voice of bar.voices) {
            const style = voice.style ?? new model.VoiceStyle();
            const normal = voice.index === 0 ? first : second;
            const color = voiceIsAudible(activeVoice, voice.index) ? normal : (muted ?? normal);
            style.colors.set(model.VoiceSubElement.Glyphs, color);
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

  /** Ponto de entrada de nota (pauta/tablatura) sob o clique, com compasso, tempo e altura/corda. */
  const entryAt = (x: number, y: number): EntryPoint | null => {
    const lookup = api.boundsLookup;
    if (!lookup) return null;
    for (const system of lookup.staffSystems) {
      // pequena folga: a corda mais grave/aguda pode cair na borda do sistema
      if (!inside(system.realBounds, x, y, 4)) continue;
      const masterBar = system.bars.find((bar) => inside(bar.realBounds, x, y, 4)) ?? system.findBarAtPos(x);
      if (!masterBar) continue;
      const bars = masterBar.bars;
      if (bars.length === 0) continue;
      const distanceTo = (bar: typeof bars[number]) => {
        const r = bar.realBounds;
        if (y < r.y) return r.y - y;
        if (y > r.y + r.h) return y - (r.y + r.h);
        return 0;
      };
      const bar = [...bars].sort((a, b) => distanceTo(a) - distanceTo(b))[0]!;
      const staff = bar.bar.staff.index;
      const master = bar.bar.masterBar;
      const barDuration = master.calculateDuration();
      const beats = bar.beats.map((beatBounds) => {
        const beat = beatBounds.beat;
        const bounds = beatBounds.realBounds ?? beatBounds.visualBounds;
        return { x: bounds.x, w: bounds.w, start: beat.playbackStart, duration: beat.playbackDuration };
      });
      const ratio = barRatioAtX(x, beats, barDuration);
      const bounds = rectOf(bar.realBounds);
      const point: EntryPoint = {
        measure: masterBar.index,
        staff,
        ratio,
        rect: rectOf(bar.visualBounds),
        click: { x, y },
      };
      if (staff === 0) point.pitch = pitchAtStaffY(y, bounds);
      else point.string = tabStringAtY(y, bounds, bar.bar.staff.tuning.length || 6);
      return point;
    }
    return null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    // impede a seleção nativa de texto/HTML ao clicar ou arrastar sobre a partitura
    event.preventDefault();
    const box = element.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const hit = hitAt(x, y);
    const intent = pointerIntent(entryMode ? "edit" : "select", hit?.kind ?? null);
    const additive = event.shiftKey;
    if (intent === "pickNote") {
      if (hit?.kind !== "note") return;
      callbacks.onNoteClick?.(hit.note);
      if (!entryMode && additive) callbacks.onMeasureClick?.(hit.item.measure, hit.item.staff ?? 0, true);
      return;
    }
    if (intent === "enter") {
      const point = entryAt(x, y);
      if (point) callbacks.onEntryClick?.(point);
      return;
    }
    if (intent === "selectMeasure" && hit) {
      if (hit.kind === "note") {
        callbacks.onMeasureClick?.(hit.item.measure, hit.item.staff ?? 0, additive);
      } else if (hit.kind === "beat") {
        callbacks.onMeasureClick?.(hit.measure, 0, additive);
      } else {
        callbacks.onMeasureClick?.(hit.measure, hit.staff, additive);
      }
    }
  };
  // mousedown/selectstart também precisam ser contidos (alguns navegadores iniciam a
  // seleção de texto no mousedown mesmo com pointerdown prevenido)
  const preventNativeSelection = (event: Event) => event.preventDefault();
  element.addEventListener("pointerdown", onPointerDown, true);
  element.addEventListener("mousedown", preventNativeSelection, true);
  element.addEventListener("selectstart", preventNativeSelection, true);

  api.playerStateChanged.on((args) => {
    emitPlaying(args.state === synth.PlayerState.Playing && !args.stopped);
  });

  api.playerPositionChanged.on((args) => {
    if (api.playerState !== synth.PlayerState.Playing) return;
    let tick = args.currentTick;
    if (ranges.length > 1 && !ranges.some((r) => tick >= r.startTick && tick < r.endTick)) {
      const next = ranges.find((r) => r.startTick > tick);
      if (next && next.startTick - tick > 1) {
        api.tickPosition = next.startTick;
        tick = next.startTick;
      }
    }
    updatePlayback(tick);
  });

  api.scoreLoaded.on(() => refreshRanges());
  api.postRenderFinished.on(() => {
    applyVoicePlayback();
    callbacks.onRender?.();
  });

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
    mutedColor = color(vars.textMuted);
    warnColor = color(vars.warn);
    paintVoices(api.score, voice1, voice2, mutedColor);
    paintOutOfTab(api.score, outOfTab, warnColor);
    api.updateSettings();
    api.render();
  }

  /** Aplica as quebras só ao modelo interno do alphaTab; o MusicXML exportado não as conhece. */
  const applyBreaks = (score: model.Score, breaks: readonly number[]) => {
    for (const track of score.tracks) {
      track.lineBreaks = new Set();
      for (const index of breaks) track.addLineBreaks(index);
    }
    appliedBreaks = breaks.join(",");
  };

  function loadMusicXml(xml: string, breaks: readonly number[] = []) {
    if (playing) stop();
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), api.settings);
    outOfTab = outOfTabKeys(score);
    paintVoices(score, voice1, voice2, mutedColor);
    paintOutOfTab(score, outOfTab, warnColor);
    applyBreaks(score, breaks);
    // o MIDI é regenerado depois do render (postRenderFinished), já sem voz inativa nem nota fora da tablatura
    voicePlaybackDirty = true;
    api.renderScore(score);
  }

  /** Atualiza as quebras de linha da peça já carregada (índices do alphaTab, ver `alphaTabBreakIndexes`). */
  function setLineBreaks(breaks: readonly number[]) {
    const score = api.score;
    if (!score || breaks.join(",") === appliedBreaks) return;
    applyBreaks(score, breaks);
    api.render();
  }

  /** Regenera o MIDI omitindo vozes inativas e notas fora da tablatura (sem alterar o desenho). */
  function loadMidiWithHidden() {
    const score = api.score;
    if (!score) return;
    const silenced = new Set<model.Note>();
    for (const track of score.tracks) {
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          for (const voice of bar.voices) {
            const audible = voiceIsAudible(activeVoice, voice.index);
            for (const beat of voice.beats) {
              for (const note of beat.notes) {
                if (!audible || outOfTab.has(outOfTabKey(bar.masterBar.index, voice.index, beat.index, note.realValue))) {
                  silenced.add(note);
                }
              }
            }
          }
        }
      }
    }
    const hidden: Array<{ beat: model.Beat; notes: model.Note[] }> = [];
    for (const track of score.tracks) {
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          for (const voice of bar.voices) {
            for (const beat of voice.beats) {
              if (!beat.notes.some((note) => silenced.has(note))) continue;
              hidden.push({ beat, notes: beat.notes });
              beat.notes = beat.notes.filter((note) => !silenced.has(note));
            }
          }
        }
      }
    }
    try {
      api.loadMidiForScore();
    } finally {
      for (const { beat, notes } of hidden) beat.notes = notes;
    }
  }

  /** Atualiza a reprodução após mudança de voz (voz ativa) ou render. */
  function applyVoicePlayback() {
    if (!voicePlaybackDirty || !api.score) return;
    loadMidiWithHidden();
    voicePlaybackDirty = false;
    refreshRanges();
    emitPlaying(false);
  }

  /** Escolhe a voz ativa (1, 2 ou ambas): limita o áudio e esmaece a outra na partitura. */
  function setVoice(next: PlaybackVoice) {
    if (next === activeVoice) return;
    activeVoice = next;
    stop();
    voicePlaybackDirty = true;
    const score = api.score;
    if (!score) return;
    paintVoices(score, voice1, voice2, mutedColor);
    api.updateSettings();
    api.render();
    applyVoicePlayback();
  }

  function playPause() {
    if (!api.score) return;
    api.playPause();
  }

  /** Para a reprodução e volta ao início do trecho atual. */
  function restart() {
    if (!api.score) return;
    api.stop();
    emitPlaying(false);
    clearPlayback();
  }

  function stop() {
    api.stop();
    emitPlaying(false);
  }

  function setSpeed(speed: number) {
    api.playbackSpeed = speed;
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
    const rects: SelectionRect[] = [];
    for (const item of selection) {
      const key = selectionKey(item);
      if (item.kind === "measure") {
        const masterBar = lookup.findMasterBarByIndex(item.measure);
        if (!masterBar) continue;
        const barBounds = masterBar.bars.find((b) => b.bar.staff.index === item.staff);
        if (barBounds?.visualBounds) rects.push({ key, rect: rectOf(barBounds.visualBounds) });
        continue;
      }
      const masterBar = lookup.findMasterBarByIndex(item.measure);
      if (!masterBar) continue;
      for (const bar of masterBar.bars) {
        for (const beatBounds of bar.beats) {
          const beat = beatBounds.beat;
          if (beat.voice.bar.staff.index !== item.staff || beat.voice.index !== item.voice || beat.index !== item.beat) continue;
          if (item.kind === "beat") {
            rects.push({ key, rect: rectOf(beatBounds.visualBounds) });
            continue;
          }
          for (const noteBounds of beatBounds.notes ?? []) {
            if (noteBounds.note.index === item.note) rects.push({ key, rect: rectOf(noteBounds.noteHeadBounds) });
          }
        }
      }
    }
    return rects;
  }

  /** Retângulo visual de uma medida numa pauta (staff 0 = notação, 1 = tablatura). */
  function getMeasureRect(measureIndex: number, staff: number): Rect | null {
    const lookup = api.boundsLookup;
    if (!lookup) return null;
    const masterBar = lookup.findMasterBarByIndex(measureIndex);
    if (!masterBar) return null;
    const barBounds = masterBar.bars.find((b) => b.bar.staff.index === staff);
    return barBounds?.visualBounds ? rectOf(barBounds.visualBounds) : null;
  }

  /** Retângulo visual de uma nota (cabeça na pauta / número na tablatura). */
  function getNoteRect(item: Extract<SelectionItem, { kind: "note" }>): Rect | null {
    const lookup = api.boundsLookup;
    if (!lookup) return null;
    const masterBar = lookup.findMasterBarByIndex(item.measure);
    if (!masterBar) return null;
    for (const bar of masterBar.bars) {
      for (const beatBounds of bar.beats) {
        const beat = beatBounds.beat;
        if (beat.voice.bar.staff.index !== item.staff || beat.voice.index !== item.voice || beat.index !== item.beat) continue;
        for (const noteBounds of beatBounds.notes ?? []) {
          if (noteBounds.note.index === item.note) return rectOf(noteBounds.noteHeadBounds);
        }
      }
    }
    return null;
  }

  /** Todos os retângulos visuais de notas (pauta e tablatura). */
  function getAllNoteRects(): Array<{
    measure: number; staff: number; voice: number; beat: number; note: number;
    rect: Rect;
  }> {
    const lookup = api.boundsLookup;
    if (!lookup) return [];
    const out: Array<{
      measure: number; staff: number; voice: number; beat: number; note: number;
      rect: Rect;
    }> = [];
    for (const system of lookup.staffSystems) {
      for (const masterBar of system.bars) {
        for (const bar of masterBar.bars) {
          const staff = bar.bar.staff.index;
          for (const beatBounds of bar.beats ?? []) {
            const voice = beatBounds.beat.voice.index;
            for (const noteBounds of beatBounds.notes ?? []) {
              out.push({
                measure: masterBar.index,
                staff,
                voice,
                beat: beatBounds.beat.index,
                note: noteBounds.note.index,
                rect: rectOf(noteBounds.noteHeadBounds),
              });
            }
          }
        }
      }
    }
    return out;
  }

  /** Retângulos das cabeças, na pauta, das notas sem posição na tablatura. */
  function getOutOfTabNoteRects(): Array<{ rect: Rect }> {
    const lookup = api.boundsLookup;
    if (!lookup || outOfTab.size === 0) return [];
    const out: Array<{ rect: Rect }> = [];
    for (const system of lookup.staffSystems) {
      for (const masterBar of system.bars) {
        for (const bar of masterBar.bars) {
          if (bar.bar.staff.index !== 0) continue;
          for (const beatBounds of bar.beats ?? []) {
            const voice = beatBounds.beat.voice.index;
            const beatIndex = beatBounds.beat.index;
            for (const noteBounds of beatBounds.notes ?? []) {
              const note = noteBounds.note;
              if (!outOfTab.has(outOfTabKey(masterBar.index, voice, beatIndex, note.realValue))) continue;
              const rect = rectOf(noteBounds.noteHeadBounds);
              if (rect.w > 0 && rect.h > 0) out.push({ rect });
            }
          }
        }
      }
    }
    return out;
  }

  /** Retângulos das notas cuja classe de altura não pertence à escala informada. */
  function getOutOfScaleNoteRects(scalePcs: readonly number[]): Array<{
    measure: number; staff: number; voice: number; beat: number; note: number; pitch: number;
    rect: Rect;
  }> {
    const lookup = api.boundsLookup;
    if (!lookup) return [];
    const scaleSet = new Set(scalePcs);
    const out: Array<{
      measure: number; staff: number; voice: number; beat: number; note: number; pitch: number;
      rect: Rect;
    }> = [];
    for (const system of lookup.staffSystems) {
      for (const masterBar of system.bars) {
        for (const bar of masterBar.bars) {
          const staff = bar.bar.staff.index;
          for (const beatBounds of bar.beats ?? []) {
            const voice = beatBounds.beat.voice.index;
            for (const noteBounds of beatBounds.notes ?? []) {
              const pitch = noteBounds.note.realValue;
              if (!scaleSet.has(pitch % 12)) {
                out.push({
                  measure: masterBar.index, staff, voice,
                  beat: beatBounds.beat.index, note: noteBounds.note.index, pitch,
                  rect: rectOf(noteBounds.noteHeadBounds),
                });
              }
            }
          }
        }
      }
    }
    return out;
  }

  return {
    api,
    colors,
    loadMusicXml,
    setLineBreaks,
    playPause,
    restart,
    stop,
    setSpeed,
    setVoice,
    setEntryMode: (enabled: boolean) => { entryMode = enabled; },
    setSelection,
    selectionRects,
    getMeasureRect,
    getNoteRect,
    getAllNoteRects,
    getOutOfTabNoteRects,
    getOutOfScaleNoteRects,
    destroy: () => {
      element.removeEventListener("pointerdown", onPointerDown, true);
      element.removeEventListener("mousedown", preventNativeSelection, true);
      element.removeEventListener("selectstart", preventNativeSelection, true);
      api.destroy();
      emitPlaying(false);
    },
  };
}
