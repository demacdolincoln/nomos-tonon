import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createScoreRenderer, type NoteClick, type PlaybackHighlight, type Rect, type SelectionRect } from "../../services/render/scoreRenderer";
import type { SelectionItem } from "../../services/render/selection";
import { useStore } from "../../state";
import { OptionGroup } from "../shared/OptionGroup";
import type { SectionLabel } from "../../core/model/score";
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
  };
}

export interface ScoreActions {
  playPause: () => void;
}

interface Props {
  xml: string;
  selection: SelectionItem[];
  speed: number;
  pickedNote: string | null;
  onSelect: (measure: number, staff: number, additive: boolean) => void;
  onSelectElement: (item: SelectionItem) => void;
  onPickNote: (hit: NoteClick) => void;
  onPlayingChange: (playing: boolean) => void;
  /** Índices de compassos após os quais há quebra de linha (ViewState, nunca exportado). */
  lineBreaksAfter: number[];
  /** Rótulos de seção do Score (exportados como marcas de ensaio em 8.2). */
  sections: SectionLabel[];
  /** Classes de altura da escala do tom atual (undefined = não marcar notas fora da escala). */
  scalePcs: number[] | undefined;
}

export const ScoreView = forwardRef<ScoreActions, Props>(function ScoreView(
  { xml, selection, speed, pickedNote, onSelect, onSelectElement, onPickNote, onPlayingChange,
    lineBreaksAfter, sections, scalePcs }, ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<ReturnType<typeof createScoreRenderer> | null>(null);
  const latest = useRef({ onSelect, onSelectElement, onPickNote, onPlayingChange });
  latest.current = { onSelect, onSelectElement, onPickNote, onPlayingChange };
  const [renderVersion, setRenderVersion] = useState(0);
  const [rects, setRects] = useState<SelectionRect[]>([]);
  const [pickedRect, setPickedRect] = useState<Rect | null>(null);
  const [playback, setPlayback] = useState<PlaybackHighlight | null>(null);
  /** Posições calculadas a partir dos bounds do alphaTab (recalculadas a cada render/redimensionamento). */
  const [lineBreakRects, setLineBreakRects] = useState<Array<{ measure: number; rect: Rect }>>([]);
  const [sectionRects, setSectionRects] = useState<Array<{
    startMeasure: number; endMeasure: number; text: string; color: string;
    startRect: Rect; endRect: Rect;
  }>>([]);
  const [outOfScaleRects, setOutOfScaleRects] = useState<Array<{ item: SelectionItem; rect: Rect }>>([]);

  // Substitui o localStorage: usa o store de viewState em IndexedDB
  const { value: viewStateData, set: setViewState } = useStore("viewState");
  const storedInternal = (viewStateData as { scoreBackground?: "light" | "paper" | "dark" } | undefined)?.scoreBackground ?? null;
  const manual: Background | null = storedInternal ? FROM_ATTR[storedInternal] : null;
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  // padrão por tema: claro no tema claro, papel no tema escuro (ui-spec 5.1.4)
  // quando manual for nulo, o background segue o tema (ou prefere-color-scheme como fallback)
  const background = manual ?? (dark ? "papel" : "claro");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(media.matches);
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

  useImperativeHandle(ref, () => ({ playPause: () => rendererRef.current?.playPause() }), []);

  // Aplica as cores do tema ao alphaTab. Só depende do fundo: renderVersion é
  // usado apenas para recalcular retângulos (abaixo), para evitar
  // loop infinito (colors() → api.render() → onRender → setRenderVersion).
  useEffect(() => {
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (!card || !rendererRef.current) return;
    card.dataset.scoreBg = ATTR[background];
    rendererRef.current.colors(themeVars(card));
  }, [background]);

  useEffect(() => {
    rendererRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    rendererRef.current?.setSelection(selection);
  }, [selection]);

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
      startMeasure: number; endMeasure: number; text: string; color: string;
      startRect: Rect; endRect: Rect;
    }> = [];
    for (const section of sections) {
      const startRect = renderer.getMeasureRect(section.startMeasure, 0);
      const endRect = section.endMeasure !== section.startMeasure
        ? renderer.getMeasureRect(section.endMeasure, 0)
        : startRect;
      if (!startRect || !endRect) continue;
      secs.push({
        startMeasure: section.startMeasure, endMeasure: section.endMeasure, text: section.text,
        color: LABEL_CLASSES[labelColorIndex(section.text)],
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
  }, [renderVersion, lineBreaksAfter, sections, scalePcs]);

  useEffect(() => {
    setPickedRect(null);
    setPlayback(null);
    rendererRef.current?.loadMusicXml(xml);
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (card && rendererRef.current) {
      card.dataset.scoreBg = ATTR[background];
      rendererRef.current.colors(themeVars(card));
    }
  }, [xml, background]);

  const choose = (value: Background) => {
    // Persiste em IndexedDB via store, preservando as quebras de linha existentes
    const internal: "light" | "paper" | "dark" = ATTR[value];
    setViewState({ lineBreaksAfter, scoreBackground: internal });
  };

  return (
    <section className={css.card} data-score-bg={ATTR[background]}>
      <OptionGroup label="fundo" options={["claro", "papel", "escuro"]} value={background} onChange={choose} />
      <div className={css.score}>
        <div className={css.scoreStage}>
          <div ref={containerRef} className={css.scoreHost}>
            {/* Sobreposição alinhada ao elemento do alphaTab (mesmo sistema de coordenadas) */}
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
              {/* Quebras de linha: marcador ↵ no fim do compasso (só exibição, nunca exportado) */}
              {lineBreakRects.map(({ measure, rect }) => (
                <div key={`lb-${measure}`} className={css.scoreLineBreak} style={{
                  left: rect.x + rect.w - 10, top: rect.y - 18, width: 12, height: 12,
                }} title={`Quebra de linha após o compasso ${measure + 1}`} aria-label={`Quebra de linha após o compasso ${measure + 1}`}>
                  ↵
                </div>
              ))}
              {/* Rótulos de seção: colchete acima dos compassos, texto no início, cor derivada do texto */}
              {sectionRects.map(({ startMeasure, endMeasure, text, color, startRect, endRect }, i) => {
                const left = startRect.x;
                const width = Math.max(12, endRect.x + endRect.w - startRect.x);
                const top = startRect.y - 24;
                return (
                  <div key={`label-${i}`} className={css.scoreLabel} style={{
                    left, top, width,
                  }} role="button" tabIndex={-1} aria-label={`Rótulo “${text}” (compasso ${startMeasure + 1} a ${endMeasure + 1})`}
                    onClick={() => latest.current.onSelect(startMeasure, 0, false)}>
                    <svg width={width} height={14} style={{ display: "block", marginBottom: 2 }}>
                      <line x1={0} y1={0} x2={width} y2={0} className={css.labelBracket} />
                      <line x1={0} y1={0} x2={0} y2={10} className={css.labelBracket} />
                      <line x1={width} y1={0} x2={width} y2={10} className={css.labelBracket} />
                    </svg>
                    <span className={color}>{text}</span>
                  </div>
                );
              })}
              {/* Notas fora da escala: contorno tracejado + bequadro/acidente */}
              {outOfScaleRects.map(({ rect }, i) => (
                <>
                  <div key={`oos-${i}`} className={css.scoreOutOfScale} style={{
                    left: rect.x - 2, top: rect.y - 2, width: rect.w + 4, height: rect.h + 4,
                  }} />
                  <div key={`oos-a-${i}`} className={css.scoreOutOfScaleAccident} style={{
                    left: rect.x + rect.w + 2, top: rect.y - 1,
                  }} aria-label="Nota fora da escala">♮</div>
                </>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
