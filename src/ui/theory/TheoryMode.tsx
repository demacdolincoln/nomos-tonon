import { useState } from "react";
import { buildScale, diatonicChords, fretboard, MODES, noteName, pentatonic, STANDARD, type Mode } from "../../core/theory/theory";
import { DEGREE_COLORS, degreeText } from "../shared/degreeColors";
import { OptionGroup } from "../shared/OptionGroup";
import css from "../app.module.css";

const MODE_NAMES: Record<Mode, string> = {
  ionian: "jônio (maior)", dorian: "dórico", phrygian: "frígio", lydian: "lídio",
  mixolydian: "mixolídio", aeolian: "eólio (menor)", locrian: "lócrio",
};
const TUNINGS = {
  "Padrão": STANDARD,
  "Drop D": [38, 45, 50, 55, 59, 64],
  "DADGAD": [38, 45, 50, 55, 57, 62],
};

export function TheoryMode() {
  const [tonic, setTonic] = useState(4);
  const [mode, setMode] = useState<Mode>("aeolian");
  const [chord, setChord] = useState<number | null>(null);
  const [tuning, setTuning] = useState<keyof typeof TUNINGS>("Padrão");
  const [system, setSystem] = useState<"todas" | "pentatônica">("todas");
  const [show, setShow] = useState<"escala" | "tríade" | "fundamental">("escala");
  const [label, setLabel] = useState<"grau" | "nota">("grau");
  const scale = buildScale(tonic, mode);
  const chords = diatonicChords(tonic, mode);
  const name = (pc: number) => noteName(pc, tonic, mode);
  const visible = (degree: number, pc: number) =>
    degree >= 0 &&
    (system === "todas" || pentatonic(scale).includes(degree)) &&
    (show === "escala" || (show === "fundamental" ? degree === 0 : chords[chord ?? 0]?.tones.includes(pc)));

  return (
    <>
      <section className={css.card}>
        <label>tom <select value={tonic} onChange={(e) => setTonic(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, pc) => <option key={pc} value={pc}>{noteName(pc, pc, mode)}</option>)}
        </select></label>{" "}
        <label>modo <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          {(Object.keys(MODES) as Mode[]).map((m) => <option key={m} value={m}>{MODE_NAMES[m]}</option>)}
        </select></label>{" "}
        <label>afinação <select value={tuning} onChange={(e) => setTuning(e.target.value as keyof typeof TUNINGS)}>
          {Object.keys(TUNINGS).map((t) => <option key={t}>{t}</option>)}
        </select></label>
        <p>escala: {scale.map(name).join(" · ")}</p>
        <div className={css.chips}>
          {chords.map((c, i) => (
            <button key={c.name} type="button" aria-pressed={chord === i} onClick={() => setChord(chord === i ? null : i)}>
              <small>{c.numeral}</small> {c.name}
            </button>
          ))}
        </div>
      </section>
      <section className={css.card}>
        <div className={css.bar}>
          <OptionGroup label="sistema" options={["todas", "pentatônica"]} value={system} onChange={setSystem} />
          <OptionGroup label="exibir" options={["escala", "tríade", "fundamental"]} value={show} onChange={setShow} />
          <OptionGroup label="rótulo" options={["grau", "nota"]} value={label} onChange={setLabel} />
        </div>
        <div className={css.scroll}>
          <table className={css.neck} aria-label="braço do violão">
            <thead><tr>{Array.from({ length: 16 }, (_, f) => <th key={f}>{f}</th>)}</tr></thead>
            <tbody>
              {fretboard(TUNINGS[tuning], scale, 15).reverse().map((frets, s) => (
                <tr key={s}>{frets.map(({ fret, pc, degree }) => (
                  <td key={fret}>{visible(degree, pc) && (
                    <span className={degree === 0 ? css.tonic : css.note} title={name(pc)}
                      style={{ background: DEGREE_COLORS[degree], color: degreeText(degree) }}>
                      {label === "grau" ? degree + 1 : name(pc)}
                    </span>
                  )}</td>
                ))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
