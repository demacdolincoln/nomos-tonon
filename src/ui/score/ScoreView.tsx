import { useEffect, useRef, useState } from "react";
import { createScoreRenderer } from "../../services/render/scoreRenderer";
import { OptionGroup } from "../shared/OptionGroup";
import css from "../app.module.css";

const KEY = "fundo-partitura";
type Background = "claro" | "papel" | "escuro";
const ATTR: Record<Background, "light" | "paper" | "dark"> = { claro: "light", papel: "paper", escuro: "dark" };

function themeVars(container: HTMLElement) {
  const style = getComputedStyle(container);
  const read = (name: string) => style.getPropertyValue(name).trim() || "#000000";
  return {
    text: read("--color-text"), text2: read("--color-text-2"), textMuted: read("--color-text-muted"),
    border: read("--color-border-staff"), accentBg: read("--color-accent-bg"),
  };
}

export function ScoreView({ xml }: { xml: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<ReturnType<typeof createScoreRenderer> | null>(null);
  const [manual, setManual] = useState<Background | null>(() => {
    try {
      const value = localStorage.getItem(KEY);
      return value === "claro" || value === "papel" || value === "escuro" ? value : null;
    } catch {
      return null;
    }
  });
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  // padrão por tema: claro no tema claro, papel no tema escuro (ui-spec 5.1.4)
  const background = manual ?? (dark ? "papel" : "claro");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const renderer = createScoreRenderer(containerRef.current);
    rendererRef.current = renderer;
    return () => renderer.destroy();
  }, []);

  useEffect(() => {
    const card = containerRef.current?.closest(`.${css.card}`) as HTMLElement | null;
    if (!card || !rendererRef.current) return;
    card.dataset.scoreBg = ATTR[background];
    rendererRef.current.colors(themeVars(card));
  }, [background]);

  useEffect(() => {
    rendererRef.current?.loadMusicXml(xml);
  }, [xml]);

  const choose = (value: Background) => {
    setManual(value);
    try { localStorage.setItem(KEY, value); } catch { /* vale só nesta sessão */ }
  };

  return (
    <section className={css.card} data-score-bg={ATTR[background]}>
      <OptionGroup label="fundo" options={["claro", "papel", "escuro"]} value={background} onChange={choose} />
      <div ref={containerRef} className={css.score} />
    </section>
  );
}
