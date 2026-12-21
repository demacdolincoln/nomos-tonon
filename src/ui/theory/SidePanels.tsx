import { useState } from "react";
import { buildScale, noteName, type Mode } from "../../core/theory/theory";
import css from "../app.module.css";

export function ScaleArcs({ tonic, mode }: { tonic: number; mode: Mode }) {
  const notes = [...buildScale(tonic, mode), tonic];
  return (
    <svg className={css.arcs} viewBox="0 0 160 50" aria-label="escala: arco acima = tom, abaixo = semitom">
      {notes.map((pc, i) => {
        const x = 10 + i * 20;
        const tone = ((notes[i + 1] ?? 0) - pc + 12) % 12 === 2;
        return (
          <g key={i}>
            <text x={x} y="29" className={pc === tonic ? css.accent : undefined}>{noteName(pc, tonic, mode)}</text>
            {i < 7 && <path d={tone ? `M${x} 16 q10 -16 20 0` : `M${x} 34 q10 16 20 0`} />}
          </g>
        );
      })}
    </svg>
  );
}

export function Compare({ tonic, mode, names }: { tonic: number; mode: Mode; names: Record<Mode, string> }) {
  const [other, setOther] = useState<Mode>("ionian");
  const row = (m: Mode, against: Mode) => (
    <>
      <p>{names[m]}</p>
      <div className={css.cells}>
        {buildScale(tonic, m).map((pc, i) => (
          <span key={i} className={pc === buildScale(tonic, against)[i] ? undefined : css.differs}>{noteName(pc, tonic, m)}</span>
        ))}
      </div>
    </>
  );
  return (
    <section className={css.card}>
      <label>comparar com <select value={other} onChange={(e) => setOther(e.target.value as Mode)}>
        {(Object.keys(names) as Mode[]).map((m) => <option key={m} value={m}>{names[m]}</option>)}
      </select></label>
      {row(mode, other)}
      {row(other, mode)}
    </section>
  );
}
