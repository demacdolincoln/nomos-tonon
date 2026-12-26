import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createScoreRenderer, type NoteClick, type PlaybackHighlight, type Rect } from "../../services/render/scoreRenderer";
import type { SelectionItem } from "../../services/render/selection";
import { useStore } from "../../state";
import { OptionGroup } from "../shared/OptionGroup";
import css from "../app.module.css";

const ATTR: Record<"light" | "paper" | "dark", "light" | "paper" | "dark"> = { light: "light", paper: "paper", dark: "dark" };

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
  const storedBackground = (viewStateData as { scoreBackground?: "light" | "paper" | "dark" } | undefined)?.scoreBackground ?? null;

  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  // padrão por tema: claro no tema claro, papel no tema escuro (ui-spec 5.1.4)
  // quando storedBackground for nulo, segue o tema automático
  const background = storedBackground ?? (dark ? "paper" : "light");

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

  useEffect(() => {
    setPickedRect(null);
    setPlayback(null);
    rendererRef.current?.loadMusicXml(xml);
  }, [xml]);

  const choose = (value: "light" | "paper" | "dark") => {
    // Persiste em IndexedDB via store
    setViewState({ lineBreaksAfter: [], scoreBackground: value });
  };

  return (
    <section className={css.card} data-score-bg={ATTR[background]}>
      <OptionGroup label="fundo" options={["claro", "papel", "escuro"]} value={background === "light" ? "claro" : background === "paper" ? "papel" : "escuro"} onChange={(v) => choose(v === "claro" ? "light" : v === "papel" ? "paper" : "dark")} />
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