import { useEffect, useMemo, useState } from "react";
import { suggestFingering } from "../../core/fingering/suggest";
import { importMidi, type ImportResult } from "../../core/formats/midi";
import { exportMusicXml } from "../../core/formats/musicxml";
import { player } from "../../services/audio";
import { OptionGroup } from "../shared/OptionGroup";
import { SHORTCUTS } from "../shared/shortcuts";
import css from "../app.module.css";

const TUNINGS = { "Padrão": [40, 45, 50, 55, 59, 64], "Drop D": [38, 45, 50, 55, 59, 64] };
const OCTAVES = { "uma abaixo": -12, original: 0, "uma acima": 12 };
export interface Loaded { name: string; result: ImportResult }

export function Composer({ file, onLoad }: { file: Loaded | null; onLoad: (f: Loaded) => void }) {
  const [octave, setOctave] = useState<keyof typeof OCTAVES>("uma abaixo");
  const [tuning, setTuning] = useState<keyof typeof TUNINGS>("Padrão");
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const score = file?.result.ok ? file.result.score : null;
  const notes = useMemo(() => suggestFingering(
    (score?.tracks[0]?.notes ?? []).map((n) => ({ ...n, pitch: n.pitch + OCTAVES[octave] })),
    { name: tuning, strings: TUNINGS[tuning] }, 0), [score, octave, tuning]);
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
      if (e.code === "Escape") setSelected(null);
      if (e.code !== SHORTCUTS.play.code || (e.target as HTMLElement).closest("input, select, button")) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className={css.card}>
      <label>abrir MIDI <input type="file" accept=".mid,.midi,audio/midi" onChange={async (e) => {
        const chosen = e.target.files?.[0];
        if (!chosen) return;
        setSelected(null);
        onLoad({ name: chosen.name, result: importMidi(new Uint8Array(await chosen.arrayBuffer())) });
      }} /></label>
      <p className={css.legend}>O arquivo é lido no navegador e não é enviado. <a href={`${import.meta.env.BASE_URL}esboco.html`}>Ver o esboço do editor</a>.</p>
      {file && !file.result.ok && <p role="alert">Não foi possível abrir: {file.result.error.code}.</p>}
      {score && (
        <>
          <p>{file?.name} · {score.measures.length} compassos · {score.tempos[0]?.bpm} BPM
            {score.tracks.length > 1 && ` · mostrando só a 1ª de ${score.tracks.length} faixas`}</p>
          <div className={css.bar}>
            <button type="button" className={css.play} onClick={toggle} aria-label={playing ? "parar" : "tocar"}>{playing ? "■" : "▶"}</button>
            <OptionGroup label="oitava" options={Object.keys(OCTAVES) as (keyof typeof OCTAVES)[]} value={octave} onChange={setOctave} />
            <OptionGroup label="afinação" options={["Padrão", "Drop D"]} value={tuning} onChange={setTuning} />
            <button type="button" className={css.end} onClick={download}>⤓ exportar MusicXML</button>
          </div>
          {missing > 0 && <p role="alert" className={css.warn}>⚠ {missing} notas fora do alcance (marcadas com ×).</p>}
          <div className={css.tab}>
            {score.measures.map((m, i) => (
              <button key={m.start} type="button" aria-pressed={selected === i} aria-label={`compasso ${i + 1}`}
                onClick={() => setSelected(selected === i ? null : i)}>
                <svg viewBox="0 0 220 84">
                  <text x="2" y="9" className={css.number}>{i + 1}</text>
                  {[0, 1, 2, 3, 4, 5].map((s) => <line key={s} x1="0" x2="220" y1={20 + s * 11} y2={20 + s * 11} />)}
                  <line x1="220" x2="220" y1="20" y2="75" />
                  {notes.filter((n) => n.start >= m.start && n.start < m.start + m.duration).map((n) => (
                    <text key={n.id} x={8 + ((n.start - m.start) / m.duration) * 205}
                      y={n.string ? 13 + n.string * 11 : 10} className={n.fret === undefined ? css.lost : css.fret}>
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
