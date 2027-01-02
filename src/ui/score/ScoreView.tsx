import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createScoreRenderer, type EntryPoint, type NoteClick, type PlaybackHighlight, type Rect, type SelectionRect } from "../../services/render/scoreRenderer";
import type { SelectionItem } from "../../services/render/selection";
import { loadViewState, updateViewState } from "../../state";
import { OptionGroup } from "../shared/OptionGroup";
import { Switch } from "../shared/Switch";
import type { SectionLabel } from "../../core/model/score";
import type { PlaybackVoice } from "../../services/render/playback";
import { alphaTabBreakIndexes } from "../../services/render/lineBreaks";
import { structureBlocks } from "../../services/render/structure";
import { resolveScoreBackground, resolveTheme, type ScoreBackground, type Theme } from "../../services/render/theme";
import css from "../app.module.css";

type Background = "claro" | "papel" | "escuro";
const ATTR: Record<Background, "light" | "paper" | "dark"> = { claro: "light", papel: "paper", escuro: "dark" };
const FROM_ATTR: Record<"light" | "paper" | "dark", Background> = { light: "claro", paper: "papel", dark: "escuro" };

/** Cinco cores de rótulo derivadas de tokens (cor não é a única informação: o texto do rótulo é o conteúdo). */
const LABEL_CLASSES = ["label0", "label1", "label2", "label3", "label4"] as const;
function labelColorIndex(text: string): 0 | 1 | 2 | 3 | 4 {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % LABEL_CLASSES.length) as 0 | 1 | 2 | 3 | 4;
}

function themeVars(container: HTMLElement) {
  const style = getComputedStyle(container);
  const read = (name: string) => style.getPropertyValue(name).trim() || "#000000";
  return {
    text: read("--color-text"), text2: read("--color-text-2"), textMuted: read("--color-text-muted"),
    border: read("--color-border-staff"),
    voice1: read("--color-voice-1"), voice2: read("--color-voice-2"),
    warn: read("--color-warn"),
  };
}

export interface ScoreActions {
  playPause: () => void;
  restart: () => void;
  setVoice: (voice: PlaybackVoice) => void;
}

export interface FretEntry {
  measure: number;
  ratio: number;
  string: number;
  fret: number;
}

interface Props {
  xml: string;
  selection: SelectionItem[];
  speed: number;
  voice: PlaybackVoice;
  pickedNote: string | null;
  onSelect: (measure: number, staff: number, additive: boolean) => void;
  onSelectSection: (section: SectionLabel, additive: boolean) => void;
  onSelectElement: (item: SelectionItem) => void;
  onPickNote: (hit: NoteClick) => void;
  /** Entrada de nota pela pauta (staff 0). A tablatura abre o campo de casa sobre a corda. */
  entryMode: boolean;
  onEntryPoint: (point: EntryPoint) => void;
  onFretEntry: (entry: FretEntry) => void;
  onPlayingChange: (playing: boolean) => void;
  /** Compassos após os quais a linha quebra (por projeto, só visualização, nunca exportado). */
  lineBreaksAfter: number[];
  /** Número de compassos da peça (para validar as quebras). */
  measureCount: number;
  /** Rótulos de seção do Score (exportados como marcas de ensaio em 8.2). */
  sections: SectionLabel[];
  /** Classes de altura da escala do tom atual (undefined = não marcar notas fora da escala). */
  scalePcs: number[] | undefined;
}

export const ScoreView = forwardRef<ScoreActions, Props>(function ScoreView(
  { xml, selection, speed, voice, pickedNote, onSelect, onSelectSection, onSelectElement, onPickNote,
    entryMode, onEntryPoint, onFretEntry, onPlayingChange,
    lineBreaksAfter, measureCount, sections, scalePcs }, ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<ReturnType<typeof createScoreRenderer> | null>(null);
  const latest = useRef({ onSelect, onSelectSection, onSelectElement, onPickNote, onEntryPoint, onFretEntry, onPlayingChange, lineBreaksAfter });
  latest.current = { onSelect, onSelectSection, onSelectElement, onPickNote, onEntryPoint, onFretEntry, onPlayingChange, lineBreaksAfter };
  const fretInputRef = useRef<HTMLInputElement>(null);
  const [fretEntry, setFretEntry] = useState<{ point: EntryPoint; value: string } | null>(null);
  const measureCountRef = useRef(measureCount);
  measureCountRef.current = measureCount;
  const [renderVersion, setRenderVersion] = useState(0);
  const [rects, setRects] = useState<SelectionRect[]>([]);
  const [pickedRect, setPickedRect] = useState<Rect | null>(null);
  const [playback, setPlayback] = useState<PlaybackHighlight | null>(null);
  /** Posições calculadas a partir dos bounds do alphaTab (recalculadas a cada render/redimensionamento). */
  const [lineBreakRects, setLineBreakRects] = useState<Array<{ measure: number; rect: Rect }>>([]);
  const [sectionRects, setSectionRects] = useState<Array<{
    startMeasure: number; endMeasure: number; text: string; color: string; level: number;
    startRect: Rect; endRect: Rect;
  }>>([]);
  const [outOfScaleRects, setOutOfScaleRects] = useState<Array<{ item: SelectionItem; rect: Rect }>>([]);
  const [outOfTabRects, setOutOfTabRects] = useState<Rect[]>([]);
  const [structureVisible, setStructureVisible] = useState(false);

  // Fundo manual persistido no store de ViewState (IndexedDB), separado do Score.
  const [manual, setManual] = useState<ScoreBackground | null>(null);
  useEffect(() => {
    let active = true;
    loadViewState()
      .then((state) => { if (active) setManual(state.scoreBackground); })
      .catch(() => {/* mantém o padrão do tema */});
    return () => { active = false; };
  }, []);
  const [rootTheme, setRootTheme] = useState<string | null>(() => document.documentElement.getAttribute("data-theme"));
  const [prefersDark, setPrefersDark] = useState(() =>
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const theme: Theme = resolveTheme(rootTheme, prefersDark);
  // padrão por tema: claro no tema claro, papel no tema escuro (ui-spec 5.2.4)
  // quando manual for nulo, o fundo segue o tema efetivo (manual na raiz ou sistema)
  const backgroundAttr = resolveScoreBackground(manual, theme);
  const background = FROM_ATTR[backgroundAttr];

  useEffect(() => {
    const root = document.documentElement;
    const onChange = () => setRootTheme(root.getAttribute("data-theme"));
    onChange();
    const observer = new MutationObserver(onChange);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setPrefersDark(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const renderer = createScoreRenderer(containerRef.current, {
      onMeasureClick: (measure, staff, additive) => latest.current.onSelect(measure, staff, additive),
      onElementClick: (item) => latest.current.onSelectElement(item),
      onNoteClick: (hit) => {
        setPickedRect(hit.rect ?? null);
        latest.current.onPickNote(hit);
      },
      onEntryClick: (point) => {
        if (point.staff === 1 && point.string !== undefined) {
          setFretEntry({ point, value: "" });
          return;
        }
        latest.current.onEntryPoint(point);
      },
      onPlayingChange: (playing) => {
        latest.current.onPlayingChange(playing);
        if (!playing) setPlayback(null);
      },
      onPlaybackChange: setPlayback,
      onRender: () => setRenderVersion((v) => v + 1),
    });
    rendererRef.current = renderer;
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    playPause: () => rendererRef.current?.playPause(),
    restart: () => rendererRef.current?.restart(),
    setVoice: (next: PlaybackVoice) => rendererRef.current?.setVoice(next),
  }), []);

  // Aplica as cores do tema/fundo ao alphaTab. Depende do fundo e do tema
  // efetivo; renderVersion é usado apenas para recalcular retângulos (abaixo),
  // para evitar loop infinito (colors() → api.render() → onRender → setRenderVersion).
  useEffect(() => {
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (!card || !rendererRef.current) return;
    card.dataset.scoreBg = backgroundAttr;
    rendererRef.current.colors(themeVars(card));
  }, [backgroundAttr, theme]);

  useEffect(() => {
    rendererRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    rendererRef.current?.setVoice(voice);
  }, [voice]);

  useEffect(() => {
    rendererRef.current?.setEntryMode(entryMode);
    if (!entryMode) setFretEntry(null);
  }, [entryMode]);

  useEffect(() => {
    if (fretEntry) fretInputRef.current?.focus();
  }, [fretEntry]);

  useEffect(() => {
    rendererRef.current?.setSelection(selection);
  }, [selection]);

  useEffect(() => {
    rendererRef.current?.setLineBreaks(alphaTabBreakIndexes(lineBreaksAfter, measureCount));
  }, [lineBreaksAfter, measureCount]);

  useEffect(() => {
    setRects(rendererRef.current?.selectionRects(selection) ?? []);
  }, [selection, renderVersion]);

  /** Recalcula as posições dos marcadores de sobreposição após cada render/redimensionamento do alphaTab. */
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const breaks: Array<{ measure: number; rect: Rect }> = [];
    for (const measure of lineBreaksAfter) {
      const rect = renderer.getMeasureRect(measure, 0);
      if (rect) breaks.push({ measure, rect });
    }
    setLineBreakRects(breaks);

    const secs: Array<{
      startMeasure: number; endMeasure: number; text: string; color: string; level: number;
      startRect: Rect; endRect: Rect;
    }> = [];
    const levelEnds: Array<number | null> = [null, null];
    const ordered = [...sections].sort((a, b) => a.startMeasure - b.startMeasure || a.endMeasure - b.endMeasure);
    for (const section of ordered) {
      const startRect = renderer.getMeasureRect(section.startMeasure, 0);
      const endRect = section.endMeasure !== section.startMeasure
        ? renderer.getMeasureRect(section.endMeasure, 0)
        : startRect;
      if (!startRect || !endRect) continue;
      const firstEnd = levelEnds[0];
      const level = firstEnd !== null && firstEnd !== undefined && section.startMeasure <= firstEnd ? 1 : 0;
      levelEnds[level] = Math.max(levelEnds[level] ?? -1, section.endMeasure);
      secs.push({
        startMeasure: section.startMeasure, endMeasure: section.endMeasure, text: section.text,
        color: LABEL_CLASSES[labelColorIndex(section.text)], level,
        startRect, endRect,
      });
    }
    setSectionRects(secs);

    const outs: Array<{ item: SelectionItem; rect: Rect }> = [];
    if (scalePcs !== undefined) {
      for (const n of renderer.getOutOfScaleNoteRects(scalePcs)) {
        outs.push({ item: { kind: "note", measure: n.measure, staff: n.staff, voice: n.voice, beat: n.beat, note: n.note }, rect: n.rect });
      }
    }
    setOutOfScaleRects(outs);

    setOutOfTabRects(renderer.getOutOfTabNoteRects().map((item) => item.rect));
  }, [renderVersion, lineBreaksAfter, sections, scalePcs, xml]);

  useEffect(() => {
    setPickedRect(null);
    setPlayback(null);
    setFretEntry(null);
    rendererRef.current?.loadMusicXml(xml, alphaTabBreakIndexes(latest.current.lineBreaksAfter, measureCountRef.current));
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (card && rendererRef.current) {
      card.dataset.scoreBg = backgroundAttr;
      rendererRef.current.colors(themeVars(card));
    }
  }, [xml, backgroundAttr]);

  const choose = (value: Background) => {
    // Persiste o fundo no ViewState (as quebras de linha são do projeto)
    const internal: "light" | "paper" | "dark" = ATTR[value];
    setManual(internal);
    void updateViewState({ scoreBackground: internal });
  };

  const blocks = structureVisible ? structureBlocks(sections, measureCount) : [];

  return (
    <section className={css.card} data-score-bg={backgroundAttr}>
      <div className={css.scoreToolbar}>
        <OptionGroup label="fundo" options={["claro", "papel", "escuro"]} value={background} onChange={choose} />
        <Switch label="faixa de estrutura" checked={structureVisible} onChange={setStructureVisible} />
      </div>
      {structureVisible && (
        <div className={css.structureStrip} role="list" aria-label="faixa de estrutura">
          {blocks.map((block) => {
            const span = block.endMeasure - block.startMeasure + 1;
            const range = span === 1
              ? `compasso ${block.startMeasure + 1}`
              : `compassos ${block.startMeasure + 1} a ${block.endMeasure + 1}`;
            const name = block.text ?? "Sem rótulo";
            return (
              <div key={`${block.startMeasure}-${block.endMeasure}`} role="listitem"
                className={`${css.structureBlock} ${block.text ? css[LABEL_CLASSES[labelColorIndex(block.text)]] : css.structureEmpty}`}
                style={{ flexGrow: span }} aria-label={`${name}: ${range}`} title={`${name} · ${range}`}>
                <span>{block.text ?? ""}</span>
              </div>
            );
          })}
        </div>
      )}
      <div className={css.score}>
        <div className={css.scoreStage}>
          {/* O alphaTab é dono deste elemento: o destroy() dele faz innerHTML = "" (apagaria a sobreposição). */}
          <div ref={containerRef} className={css.scoreHost} data-entry={entryMode ? "true" : undefined} />
          {/* Sobreposição irmã do host, na mesma origem do stage (coordenadas do boundsLookup) */}
          <div className={css.scoreOverlay} aria-hidden="true">
              {/* Seleção de compassos/elementos/notas */}
              {rects.map(({ key, rect }) => (
                <div key={key} className={css.scoreSelected} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />
              ))}
              {/* Reprodução: compasso em execução e notas ativas */}
              {playback?.measureRect && (
                <div className={css.scorePlaying} style={{
                  left: playback.measureRect.x, top: playback.measureRect.y,
                  width: playback.measureRect.w, height: playback.measureRect.h,
                }} />
              )}
              {playback?.notes.map((r, i) => (
                <div key={`n${i}`} className={css.scoreSounding} style={{
                  left: r.x - 2, top: r.y - 2, width: r.w + 4, height: r.h + 4,
                }} />
              ))}
              {/* Nota escolhida para edição */}
              {pickedRect && pickedNote && (
                <div className={css.scorePicked} style={{
                  left: pickedRect.x, top: pickedRect.y, width: pickedRect.w, height: pickedRect.h,
                }} />
              )}
              {/* Quebras de linha: ícone no fim do compasso (só exibição, nunca exportado) */}
              {lineBreakRects.map(({ measure, rect }) => (
                <div key={`lb-${measure}`} className={css.scoreLineBreak} style={{
                  left: rect.x + rect.w - 10, top: rect.y - 18, width: 12, height: 12,
                }} title={`Quebra de linha após o compasso ${measure + 1}`} aria-label={`Quebra de linha após o compasso ${measure + 1}`}>
                  <svg viewBox="0 0 12 12" width={12} height={12} aria-hidden="true">
                    <path d="M10 1v5H3M5.5 3.5 3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              ))}
              {/* Notas fora da tablatura: anel em volta da cabeça (a cor vem do alphaTab) */}
              {outOfTabRects.map((rect, i) => (
                <div key={`oot-${i}`} className={css.scoreOutOfTab} style={{
                  left: rect.x - 4, top: rect.y - 4, width: rect.w + 8, height: rect.h + 8,
                }} aria-label="Nota fora da tablatura" />
              ))}
              {/* Notas fora da escala: contorno tracejado + bequadro/acidente */}
              {outOfScaleRects.map(({ rect }, i) => (
                <Fragment key={`oos-${i}`}>
                  <div className={css.scoreOutOfScale} style={{
                    left: rect.x - 2, top: rect.y - 2, width: rect.w + 4, height: rect.h + 4,
                  }} />
                  <div className={css.scoreOutOfScaleAccident} style={{
                    left: rect.x + rect.w + 2, top: rect.y - 1,
                  }} aria-label="Nota fora da escala">♮</div>
                </Fragment>
              ))}
          </div>
          {/* Rótulos ficam numa camada acima do alphaTab para receber o clique, sem cobrir a seleção. */}
          <div className={css.scoreLabelLayer}>
            {sectionRects.map(({ startMeasure, endMeasure, text, color, level, startRect, endRect }, i) => {
              const left = startRect.x;
              const width = Math.max(12, endRect.x + endRect.w - startRect.x);
              const top = startRect.y - 24 - level * 16;
              return (
                <div key={`label-${i}`} className={css.scoreLabel} style={{
                  left, top, width,
                }} role="button" tabIndex={-1} data-level={level}
                  aria-label={`Rótulo “${text}” (compasso ${startMeasure + 1} a ${endMeasure + 1})`}
                  onClick={(e) => latest.current.onSelectSection({ startMeasure, endMeasure, text }, e.shiftKey)}>
                  <svg width={width} height={14} className={css[color]} style={{ display: "block", marginBottom: 2 }}>
                    <line x1={0} y1={0} x2={width} y2={0} className={css.labelBracket} />
                    <line x1={0} y1={0} x2={0} y2={10} className={css.labelBracket} />
                    <line x1={width} y1={0} x2={width} y2={10} className={css.labelBracket} />
                  </svg>
                </div>
              );
            })}
          </div>
          {fretEntry && (
            <div className={css.entryOverlay}>
              <input
                ref={fretInputRef}
                className={css.fretInput}
                style={{ left: fretEntry.point.click.x - 14, top: fretEntry.point.click.y - 13 }}
                value={fretEntry.value}
                inputMode="numeric"
                maxLength={2}
                aria-label={`Casa na corda ${fretEntry.point.string}`}
                onChange={(e) => setFretEntry({ ...fretEntry, value: e.target.value.replace(/\D/g, "") })}
                onKeyDown={(e) => {
                  if (e.code === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    setFretEntry(null);
                    return;
                  }
                  if (e.code === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    const fret = Number(fretEntry.value);
                    if (fretEntry.value === "" || !Number.isInteger(fret)) return;
                    const point = fretEntry.point;
                    if (point.string === undefined) return;
                    setFretEntry(null);
                    latest.current.onFretEntry({
                      measure: point.measure, ratio: point.ratio, string: point.string, fret,
                    });
                  }
                }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
