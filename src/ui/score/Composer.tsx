import { useEffect, useMemo, useRef, useState } from "react";
import { spans } from "../../core/model/rhythm";
import { arrange } from "../../core/model/arrange";
import { bestShift, suggestFingering } from "../../core/fingering/suggest";
import { importMidi, type ImportResult } from "../../core/formats/midi";
import { ScoreView } from "./ScoreView";
import { exportMusicXml } from "../../core/formats/musicxml";
import { player } from "../../services/audio";
import { selectionEvents } from "../../services/audio/selection";
import { OptionGroup } from "../shared/OptionGroup";
import { SHORTCUTS } from "../shared/shortcuts";
import { Switch } from "../shared/Switch";
import { BassPanel } from "./BassPanel";
import { Rhythm, timeX } from "./Rhythm";
import type { Note } from "../../core/model/score";
import css from "../app.module.css";

const TUNINGS = { "Padrão": [40, 45, 50, 55, 59, 64], "Drop D": [38, 45, 50, 55, 59, 64] };
const OCTAVES = { "uma abaixo": -12, original: 0, "uma acima": 12 };
type Spot = { string: number; fret: number };
const SPEEDS = { "50%": 0.5, "75%": 0.75, "100%": 1 };
const WARNINGS: Record<string, string> = {
  track_without_durations: "Uma faixa do arquivo não tinha durações e foi ignorada.",
  durations_estimated: "O arquivo não traz durações: foram estimadas pela nota seguinte.",
  extra_voices: "Há trechos com mais de duas vozes: algumas durações foram encurtadas.",
  percussion_ignored: "A percussão foi ignorada.",
  note_without_end: "Há notas sem fim no arquivo.",
};
export interface Loaded {
  added?: Note[];
  removed?: string[];
  track?: number;
  name: string; result: ImportResult;
  octave: keyof typeof OCTAVES; tuning: keyof typeof TUNINGS; edits: Record<string, Spot>;
}

interface Saving { enabled: boolean; toggle: (on: boolean) => void; error: boolean }
interface Props { file: Loaded | null; onLoad: (f: Loaded) => void; saving: Saving }

export function Composer({ file, onLoad, saving }: Props) {
  const octave = file?.octave ?? "original";
  const tuning = file?.tuning ?? "Padrão";
  const [note, setNote] = useState<string | null>(null);
  // mudar oitava ou afinação invalida as posições escolhidas
  const change = (patch: Partial<Loaded>) => { if (file) onLoad({ ...file, edits: {}, ...patch }); };
  const [selected, setSelected] = useState<number[]>([]);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("100%");
  const [playing, setPlaying] = useState(false);
  const score = file?.result.ok ? file.result.score : null;
  const notes = useMemo(() => suggestFingering(
    arrange((score?.tracks[file?.track ?? 0]?.notes ?? []).map((n) => ({ ...n, pitch: n.pitch + OCTAVES[octave] })),
      file?.added ?? [], file?.removed ?? []).map((n) => {
      const edit = file?.edits[n.id];
      return edit ? { ...n, ...edit, positionSource: "manual" as const } : n;
    }),
    { name: tuning, strings: TUNINGS[tuning] }, 0), [score, octave, tuning, file?.edits, file?.track, file?.added, file?.removed]);
  const current = notes.find((n) => n.id === note);
  const taken = notes.filter((n) => current && n.id !== current.id && n.start === current.start).map((n) => n.string);
  const alternatives = current ? TUNINGS[tuning].map((open, i) => ({ string: 6 - i, fret: current.pitch - open }))
    .filter((a) => a.fret >= 0 && a.fret <= 19 && !taken.includes(a.string)).reverse() : [];
  const choose = (spot?: Spot) => {
    if (!file || !current) return;
    const edits = { ...file.edits };
    if (spot) edits[current.id] = spot;
    else delete edits[current.id];
    onLoad({ ...file, edits });
  };
  const voices = useMemo(() => [spans(notes.filter((n) => n.voice === 1)), spans(notes.filter((n) => n.voice === 2))] as const, [notes]);
  const missing = notes.filter((n) => n.fret === undefined).length;

  const timer = useRef<number | undefined>(undefined);
  const toggle = () => {
    window.clearTimeout(timer.current);
    if (playing) { player.stop(); setPlaying(false); return; }
    const events = score ? selectionEvents(notes, score.measures, selected) : [];
    if (events.length === 0) return;
    const seconds = player.play(events, (score?.tempos[0]?.bpm ?? 120) * SPEEDS[speed]);
    timer.current = window.setTimeout(() => setPlaying(false), seconds * 1000 + 100);
    setPlaying(true);
  };
  const xml = useMemo(() => {
    if (!score?.tracks[file?.track ?? 0] || !file) return null;
    return exportMusicXml({ ...score, tracks: [{ ...score.tracks[file.track ?? 0]!, tuning: { name: tuning, strings: TUNINGS[tuning] }, notes }] },
      file.name.replace(/\.midi?$/i, ""));
  }, [score, file, tuning, notes]);
  const download = () => {
    if (!xml) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" }));
    link.download = `${file?.name.replace(/\.midi?$/i, "")}.musicxml`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  useEffect(() => () => player.stop(), []);
  useEffect(() => { player.stop(); setPlaying(false); }, [file, octave, tuning, selected, speed]);
  const addedCount = (file?.added?.length ?? 0) + (file?.removed?.length ?? 0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") { setSelected([]); setNote(null); }
      if (current && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
        e.preventDefault();
        const step = e.code === "ArrowUp" ? -1 : 1;
        const next = alternatives[alternatives.findIndex((a) => a.string === current.string) + step];
        if (next) choose(next);
      }
      if (e.code !== SHORTCUTS.play.code || (e.target as HTMLElement).closest("input, select, button, label")) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className={css.card}>
      <div className={css.save}>
        <Switch label="salvar no navegador" checked={saving.enabled} onChange={saving.toggle} />
        {saving.error && <span role="alert" className={css.warn}>Não foi possível usar o armazenamento.</span>}
      </div>
      <label>abrir MIDI <input type="file" accept=".mid,.midi,audio/midi" onChange={async (e) => {
        const chosen = e.target.files?.[0];
        if (!chosen) return;
        setSelected([]);
        setNote(null);
        const result = importMidi(new Uint8Array(await chosen.arrayBuffer()));
        const shift = result.ok ? bestShift(result.score.tracks[0]!.notes.map((n) => n.pitch)) : 0;
        const octave = shift === 0 ? "original" : shift < 0 ? "uma abaixo" : "uma acima";
        onLoad({ name: chosen.name, result, octave, tuning: "Padrão", edits: {} });
      }} /></label>
      <p className={css.legend}>O arquivo é lido no navegador e não é enviado. <a href={`${import.meta.env.BASE_URL}esboco.html`}>Ver o esboço do editor</a>.</p>
      {file && !file.result.ok && <p role="alert">Não foi possível abrir: {file.result.error.code}.</p>}
      {score && (
        <>
          <p>{file?.name} · {score.measures.length} compassos · {score.tempos[0]?.bpm} BPM
          </p>
          {file?.result.ok && file.result.warnings.map((w, i) => <p key={i} className={css.warn}>⚠ {WARNINGS[w.code]}</p>)}
          <div className={css.bar}>
            <button type="button" className={css.play} onClick={toggle} aria-label={playing ? "parar" : "tocar"}>{playing ? "■" : "▶"}</button>
            <OptionGroup label="andamento" options={["50%", "75%", "100%"]} value={speed} onChange={setSpeed} />
            {score.tracks.length > 1 && <OptionGroup label="faixa" options={score.tracks.map((_, i) => String(i + 1))}
              value={String((file?.track ?? 0) + 1)} onChange={(v) => change({ track: Number(v) - 1, added: [], removed: [] })} />}
            <OptionGroup label="oitava" options={Object.keys(OCTAVES) as (keyof typeof OCTAVES)[]} value={octave} onChange={(v) => change({ octave: v })} />
            <OptionGroup label="afinação" options={["Padrão", "Drop D"]} value={tuning} onChange={(v) => change({ tuning: v })} />
            <button type="button" className={css.end} onClick={download}>⤓ exportar MusicXML</button>
          </div>
          {missing > 0 && <p role="alert" className={css.warn}>⚠ {missing} notas fora do alcance (marcadas com ×).</p>}
          <p className={css.legend}>{selected.length ? `Seleção: ${[...selected].sort((a, b) => a - b).map((i) => i + 1).join(", ")}. ` : ""}Clique num compasso; Shift+clique soma; Esc limpa.</p>
          {file && selected.length > 0 && (
            <BassPanel key={tuning} lowest={TUNINGS[tuning][0]!} measures={selected.flatMap((i) => score.measures[i] ?? [])} notes={notes}
              added={file.added ?? []} removed={file.removed ?? []} flats={(score.keyHint?.fifths ?? 0) < 0}
              onChange={(added, removed) => onLoad({ ...file, added, removed })} />
          )}
          {file && addedCount > 0 && <button type="button" onClick={() => onLoad({ ...file, added: [], removed: [] })}>desfazer todos os baixos</button>}
          <div className={css.picker}>
            {!current ? <span>Clique num número para escolher a corda (↑ ↓ trocam).</span> : (<>
              <span>Nota selecionada:</span>
              {alternatives.map((a) => (
                <button key={a.string} type="button" aria-pressed={a.string === current.string} onClick={() => choose(a)}>
                  {a.string}ª · casa {a.fret}
                </button>
              ))}
              {file?.edits[current.id] && <button type="button" onClick={() => choose()}>voltar à sugestão</button>}
            </>)}
          </div>
          {xml && <ScoreView xml={xml} />}
          <div className={css.tab}>
            {score.measures.map((m, i) => (
              <button key={m.start} type="button" aria-pressed={selected.includes(i)} aria-label={`compasso ${i + 1}`}
                onClick={(e) => setSelected((list) => e.shiftKey
                  ? (list.includes(i) ? list.filter((x) => x !== i) : [...list, i])
                  : list.length === 1 && list[0] === i ? [] : [i])}>
                <svg viewBox={voices[1].length ? "0 -24 220 132" : "0 0 220 108"}>
                  <Rhythm voices={voices} measure={m} />
                  <text x="2" y={voices[1].length ? -14 : 9} className={css.number}>{i + 1}</text>
                  {[0, 1, 2, 3, 4, 5].map((s) => <line key={s} x1="0" x2="220" y1={20 + s * 11} y2={20 + s * 11} />)}
                  <line x1="220" x2="220" y1="20" y2="75" />
                  {notes.filter((n) => n.start >= m.start && n.start < m.start + m.duration).map((n) => (
                    <text key={n.id} x={timeX(n.start, m)}
                      y={n.string ? 13 + n.string * 11 : 10}
                      onClick={(e) => { e.stopPropagation(); setNote(n.id); }}
                      className={[n.fret === undefined ? css.lost : css.fret, n.id === note ? css.picked : "",
                        n.positionSource === "manual" ? css.manual : ""].join(" ")}>
                      {n.fret ?? "×"}
                    </text>
                  ))}
                </svg>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
