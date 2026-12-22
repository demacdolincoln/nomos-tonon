import { useEffect, useMemo, useState } from "react";
import { spans } from "../../core/model/rhythm";
import { suggestFingering } from "../../core/fingering/suggest";
import { importMidi, type ImportResult } from "../../core/formats/midi";
import { exportMusicXml } from "../../core/formats/musicxml";
import { player } from "../../services/audio";
import { OptionGroup } from "../shared/OptionGroup";
import { SHORTCUTS } from "../shared/shortcuts";
import { Switch } from "../shared/Switch";
import { Rhythm, timeX } from "./Rhythm";
import css from "../app.module.css";

const TUNINGS = { "Padrão": [40, 45, 50, 55, 59, 64], "Drop D": [38, 45, 50, 55, 59, 64] };
const OCTAVES = { "uma abaixo": -12, original: 0, "uma acima": 12 };
type Spot = { string: number; fret: number };
export interface Loaded {
  name: string; result: ImportResult;
  octave: keyof typeof OCTAVES; tuning: keyof typeof TUNINGS; edits: Record<string, Spot>;
}

interface Saving { enabled: boolean; toggle: (on: boolean) => void; error: boolean }
interface Props { file: Loaded | null; onLoad: (f: Loaded) => void; saving: Saving }

export function Composer({ file, onLoad, saving }: Props) {
  const octave = file?.octave ?? "uma abaixo";
  const tuning = file?.tuning ?? "Padrão";
  const [note, setNote] = useState<string | null>(null);
  // mudar oitava ou afinação invalida as posições escolhidas
  const change = (patch: Partial<Loaded>) => { if (file) onLoad({ ...file, edits: {}, ...patch }); };
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const score = file?.result.ok ? file.result.score : null;
  const notes = useMemo(() => suggestFingering(
    (score?.tracks[0]?.notes ?? []).map((n) => {
      const edit = file?.edits[n.id];
      return { ...n, pitch: n.pitch + OCTAVES[octave], ...(edit && { ...edit, positionSource: "manual" as const }) };
    }),
    { name: tuning, strings: TUNINGS[tuning] }, 0), [score, octave, tuning, file?.edits]);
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

  const toggle = () => {
    if (playing) { player.stop(); setPlaying(false); return; }
    const measure = selected === null ? undefined : score?.measures[selected];
    const chosen = measure ? notes.filter((n) => n.start >= measure.start && n.start < measure.start + measure.duration) : notes;
    if (chosen.length === 0) return;
    const from = measure?.start ?? 0;
    player.play(chosen.map((n) => ({ midi: n.pitch, tick: n.start - from, duration: n.duration })), score?.tempos[0]?.bpm);
    setPlaying(true);
  };
  const download = () => {
    if (!score?.tracks[0] || !file) return;
    const title = file.name.replace(/\.midi?$/i, "");
    const xml = exportMusicXml({ ...score, tracks: [{ ...score.tracks[0], tuning: { name: tuning, strings: TUNINGS[tuning] }, notes }] }, title);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" }));
    link.download = `${title}.musicxml`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  useEffect(() => () => player.stop(), []);
  useEffect(() => { player.stop(); setPlaying(false); }, [file, octave, tuning, selected]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") { setSelected(null); setNote(null); }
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
        setSelected(null);
        setNote(null);
        const result = importMidi(new Uint8Array(await chosen.arrayBuffer()));
        onLoad({ name: chosen.name, result, octave: "uma abaixo", tuning: "Padrão", edits: {} });
      }} /></label>
      <p className={css.legend}>O arquivo é lido no navegador e não é enviado. <a href={`${import.meta.env.BASE_URL}esboco.html`}>Ver o esboço do editor</a>.</p>
      {file && !file.result.ok && <p role="alert">Não foi possível abrir: {file.result.error.code}.</p>}
      {score && (
        <>
          <p>{file?.name} · {score.measures.length} compassos · {score.tempos[0]?.bpm} BPM
            {score.tracks.length > 1 && ` · mostrando só a 1ª de ${score.tracks.length} faixas`}</p>
          <div className={css.bar}>
            <button type="button" className={css.play} onClick={toggle} aria-label={playing ? "parar" : "tocar"}>{playing ? "■" : "▶"}</button>
            <OptionGroup label="oitava" options={Object.keys(OCTAVES) as (keyof typeof OCTAVES)[]} value={octave} onChange={(v) => change({ octave: v })} />
            <OptionGroup label="afinação" options={["Padrão", "Drop D"]} value={tuning} onChange={(v) => change({ tuning: v })} />
            <button type="button" className={css.end} onClick={download}>⤓ exportar MusicXML</button>
          </div>
          {missing > 0 && <p role="alert" className={css.warn}>⚠ {missing} notas fora do alcance (marcadas com ×).</p>}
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
          <div className={css.tab}>
            {score.measures.map((m, i) => (
              <button key={m.start} type="button" aria-pressed={selected === i} aria-label={`compasso ${i + 1}`}
                onClick={() => setSelected(selected === i ? null : i)}>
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
