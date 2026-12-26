import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createScoreRenderer, type NoteClick, type PlaybackHighlight, type Rect } from "../../services/render/scoreRenderer";
import type { SelectionItem } from "../../services/render/selection";
import { useStore } from "../../state";
import { OptionGroup } from "../shared/OptionGroup";
import css from "../app.module.css";

type Background = "claro" | "papel" | "escuro";
const ATTR: Record<Background, "light" | "paper" | "dark"> = { claro: "light", papel: "paper", escuro: "dark" };
const FROM_ATTR: Record<"light" | "paper" | "dark", Background> = { light: "claro", paper: "papel", dark: "escuro" };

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
}

export const ScoreView = forwardRef<ScoreActions, Props>(function ScoreView(
  { xml, selection, speed, pickedNote, onSelect, onSelectElement, onPickNote, onPlayingChange }, ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<ReturnType<typeof createScoreRenderer> | null>(null);
  const latest = useRef({ onSelect, onSelectElement, onPickNote, onPlayingChange });
  latest.current = { onSelect, onSelectElement, onPickNote, onPlayingChange };
  const [renderVersion, setRenderVersion] = useState(0);
  const [rects, setRects] = useState<Rect[]>([]);
  const [pickedRect, setPickedRect] = useState<Rect | null>(null);
  const [playback, setPlayback] = useState<PlaybackHighlight | null>(null);

  // Substitui o localStorage: usa o store de viewState em IndexedDB
  const { value: viewStateData, set: setViewState } = useStore("viewState");
  const storedInternal = (viewStateData as { scoreBackground?: "light" | "paper" | "dark" } | undefined)?.scoreBackground ?? null;
  const manual: Background | null = storedInternal ? FROM_ATTR[storedInternal] : null;
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const [theme, setTheme] = useState<string | null>(null);
  // padrão por tema: claro no tema claro, papel no tema escuro (ui-spec 5.1.4)
  // quando manual for nulo, o background segue o tema (ou prefere-color-scheme como fallback)
  const background = manual ?? (dark ? "papel" : "claro");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // Observa mudanças no atributo data-theme e atualiza o background correspondente
  useEffect(() => {
    const html = document.documentElement;
    const updateTheme = () => {
      const current = html.getAttribute("data-theme");
      setTheme(current);
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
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

  useEffect(() => {
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (!card || !rendererRef.current) return;
    card.dataset.scoreBg = ATTR[background];
    rendererRef.current.colors(themeVars(card));
  }, [background, renderVersion]);

  useEffect(() => {
    rendererRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    rendererRef.current?.setSelection(selection);
  }, [selection]);

  useEffect(() => {
    setRects(rendererRef.current?.selectionRects(selection) ?? []);
  }, [selection, renderVersion]);

  useEffect(() => {
    setPickedRect(null);
    setPlayback(null);
    rendererRef.current?.loadMusicXml(xml);
  }, [xml]);

  const choose = (value: Background) => {
    // Persiste em IndexedDB via store
    const internal: "light" | "paper" | "dark" = ATTR[value];
    setViewState({ lineBreaksAfter: [], scoreBackground: internal });
  };

  return (
    <section className={css.card} data-score-bg={ATTR[background]}>
      <OptionGroup label="fundo" options={["claro", "papel", "escuro"]} value={background} onChange={choose} />
      <div className={css.score}>
        <div className={css.scoreStage}>
          <div ref={containerRef} className={css.scoreHost} />
          <div className={css.scoreOverlay} aria-hidden="true">
            {rects.map((r, i) => (
              <div key={i} className={css.scoreSelected} style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />
            ))}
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
            {pickedRect && pickedNote && (
              <div className={css.scorePicked} style={{
                left: pickedRect.x, top: pickedRect.y, width: pickedRect.w, height: pickedRect.h,
              }} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
});