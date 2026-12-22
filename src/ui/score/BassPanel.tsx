import { useState } from "react";
import { arrange, bassNotes } from "../../core/model/arrange";
import type { Measure, Note } from "../../core/model/score";
import css from "../app.module.css";

const SHARPS = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
const FLATS = "C D♭ D E♭ E F G♭ G A♭ A B♭ B".split(" ");

interface Props {
  lowest: number; measures: Measure[]; notes: Note[]; added: Note[]; removed: string[]; flats: boolean;
  onChange: (added: Note[], removed: string[]) => void;
}

export function BassPanel({ lowest, measures, notes, added, removed, flats, onChange }: Props) {
  const [pitch, setPitch] = useState(45);
  const [beat, setBeat] = useState(0);
  const [beats, setBeats] = useState(2);
  const count = measures[0]?.timeSignature[0] ?? 4;

  const add = () => {
    const fresh = bassNotes(measures, pitch, beat, beats);
    // um novo baixo também substitui os acrescentados antes no mesmo trecho
    onChange(arrange(added, fresh, []), removed);
  };
  const clear = () => {
    const inside = (n: Note) => measures.some((m) => n.start >= m.start && n.start < m.start + m.duration);
    const gone = notes.filter((n) => n.voice === 2 && inside(n)).map((n) => n.id);
    onChange(added.filter((n) => !inside(n)), [...new Set([...removed, ...gone.filter((id) => !added.some((a) => a.id === id))])]);
  };

  return (
    <div className={css.bass}>
      <label>baixo <select value={pitch} onChange={(e) => setPitch(Number(e.target.value))}>
        {Array.from({ length: 20 }, (_, i) => lowest + i).map((p) => (
          <option key={p} value={p}>{(flats ? FLATS : SHARPS)[p % 12]}{Math.floor(p / 12) - 1}</option>
        ))}
      </select></label>
      <label>no tempo <select value={beat} onChange={(e) => setBeat(Number(e.target.value))}>
        {Array.from({ length: count }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}
      </select></label>
      <label>durando <select value={beats} onChange={(e) => setBeats(Number(e.target.value))}>
        {Array.from({ length: count }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i ? "tempos" : "tempo"}</option>)}
      </select></label>
      <button type="button" onClick={add}>+ adicionar</button>
      <button type="button" onClick={clear}>limpar baixos da seleção</button>
    </div>
  );
}
