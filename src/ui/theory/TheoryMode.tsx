import { useEffect, useState } from "react";
import { buildScale, diatonicChords, fretboard, MODES, noteName, pentatonic, STANDARD, type Mode } from "../../core/theory/theory";
import { DEGREE_COLORS, degreeText } from "../shared/degreeColors";
import { OptionGroup } from "../shared/OptionGroup";
import { Circle } from "./Circle";
import { cagedWindows, compactRange, notesPerString } from "../../core/theory/positions";
import { chordShapes } from "../../core/theory/shapes";
import { ChordDiagram } from "./ChordDiagram";
import { borrowedChords, functions, keySignature, secondaryDominantChords } from "../../core/theory/harmony";
import { Compare, ScaleArcs } from "./SidePanels";
import { MOODS } from "../../core/theory/moods";
import { parseKey } from "../../core/theory/parseKey";
import { KeySignature } from "../shared/KeySignature";
import { chordEvents, scaleEvents } from "../../services/audio";
import { SHORTCUTS } from "../shared/shortcuts";
import { usePlayback } from "./usePlayback";
import type { ExtraChord } from "./ChordCircle";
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

export function TheoryMode({ onTakeToComposition }: { onTakeToComposition?: (tonic: number, mode: Mode) => void }) {
  const [tonic, setTonic] = useState(4);
  const [mode, setMode] = useState<Mode>("aeolian");
  const [chord, setChord] = useState<number | null>(null);
  const [tuning, setTuning] = useState<keyof typeof TUNINGS>("Padrão");
  const [system, setSystem] = useState<"todas" | "CAGED" | "3 por corda" | "pentatônica">("todas");
  const [position, setPosition] = useState("1");
  const [show, setShow] = useState<"escala" | "tríade" | "fundamental">("escala");
  const [label, setLabel] = useState<"grau" | "nota">("grau");
  const [compact, setCompact] = useState(false);
  const [extra, setExtra] = useState<ExtraChord | null>(null);
  const scale = buildScale(tonic, mode);
  const chords = diatonicChords(tonic, mode);
  const name = (pc: number) => noteName(pc, tonic, mode);
  const selected = chords[chord ?? 0];
  const pentaPcs = scale.filter((_, i) => pentatonic(scale).includes(i));
  const positions = system === "CAGED" ? ["C", "A", "G", "E", "D"]
    : system === "3 por corda" ? ["1", "2", "3", "4", "5", "6", "7"]
    : system === "pentatônica" ? ["1", "2", "3", "4", "5"] : [];
  const index = Math.max(0, positions.indexOf(position));
  const parent = (tonic - MODES.ionian[Object.keys(MODES).indexOf(mode)]! + 12) % 12;
  const windows = system === "CAGED" ? cagedWindows(index, parent, 15) : [];
  const chosen = system === "3 por corda" ? notesPerString(TUNINGS[tuning], scale, index, 3, 15)
    : system === "pentatônica" ? notesPerString(TUNINGS[tuning], pentaPcs, index, 2, 15) : [];
  /** s: índice da corda, 0 = 6ª. */
  const inSystem = (s: number, fret: number) =>
    system === "todas" || windows.some(([a, b]) => fret >= a && fret <= b) || chosen.some(([x, f]) => x === s && f === fret);
  const region = (fret: number) =>
    windows.some(([a, b]) => fret >= a && fret <= b) ||
    (chosen.length > 0 && fret > 0 && fret >= Math.min(...chosen.map((c) => c[1])) && fret <= Math.max(...chosen.map((c) => c[1])));
  const systemFrets = windows[0] ?? chosen.map((c) => c[1]);
  const [first, last] = compact ? compactRange([...systemFrets]) : [0, 15];
  const shown = (fret: number) => fret >= first && fret <= last;
  const selectExtra = (c: ExtraChord) => {
    const same = extra?.name === c.name && extra.role === c.role;
    setExtra(same ? null : c);
    setChord(null);
    setShow(same ? "escala" : "tríade");
  };
  // O sistema filtra só a exibição "escala"; tríade e fundamental mostram todas as suas notas.
  const visible = (degree: number, pc: number, s: number, fret: number) => {
    if (show === "tríade") return (extra ?? selected ?? chords[0])?.tones.includes(pc) ?? false;
    if (degree < 0) return false;
    if (show === "fundamental") return degree === 0;
    return inSystem(s, fret);
  };

  const [error, setError] = useState("");
  const selectChord = (i: number) => {
    const next = chord === i ? null : i;
    setChord(next);
    setExtra(null);
    setShow(next === null ? "escala" : "tríade");
  };
  const changeKey = (t: number, m: Mode) => {
    setTonic(t);
    setMode(m);
    setChord(null);
    setExtra(null);
    setShow("escala");
  };

  const signature = keySignature(tonic, mode);
  const count = Math.abs(signature);
  const accidentals = (signature > 0 ? "F♯ C♯ G♯ D♯ A♯ E♯ B♯" : "B♭ E♭ A♭ D♭ G♭ C♭ F♭").split(" ").slice(0, count).join(" ");
  const roles = functions(mode);
  const current = extra ?? selected ?? chords[0]!;
  const quality = /(m|°|\+)7?$/.exec(current.name)?.[1] ?? "";

  const { playing, toggle, stop } = usePlayback();
  const playChord = () => toggle("acorde", chordEvents(current.tones));
  const playScale = () => toggle("escala", scaleEvents(scale));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.code !== SHORTCUTS.play.code || target.closest("input, select, button, textarea")) return;
      event.preventDefault();
      (chord === null ? playScale : playChord)();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  // o som para quando o tom muda
  useEffect(() => stop, [tonic, mode, stop]);

  return (
    <div className={css.layout}>
      <div>
        <section className={css.card}>
          <label>tom e modo <input className={css.input} placeholder="ex.: Ré dórico" onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            const key = parseKey(e.currentTarget.value);
            setError(key ? "" : "Não reconhecido. Tente “Ré dórico”.");
            if (key) changeKey(key.tonic, key.mode);
          }} /></label>
          {error && <p role="alert">{error}</p>}
          <label>tom <select value={tonic} onChange={(e) => changeKey(Number(e.target.value), mode)}>
            {Array.from({ length: 12 }, (_, pc) => <option key={pc} value={pc}>{noteName(pc, pc, mode)}</option>)}
          </select></label>
          <label>modo <select value={mode} onChange={(e) => changeKey(tonic, e.target.value as Mode)}>
            {(Object.keys(MODES) as Mode[]).map((m) => <option key={m} value={m}>{MODE_NAMES[m]}</option>)}
          </select></label>
          <KeySignature value={signature} />
          <p>Armadura: {count === 0 ? "nenhum acidente" : `${count} ${signature > 0 ? (count > 1 ? "sustenidos" : "sustenido") : count > 1 ? "bemóis" : "bemol"} (${accidentals})`}</p>
          <p className={css.legend}>{MOODS[mode]}</p>
          {onTakeToComposition && (
            <button type="button" className={css.play} onClick={() => onTakeToComposition(tonic, mode)}
              aria-label="Levar tom, modo e escala para a composição">
              Levar para composição
            </button>
          )}
        </section>
        <section className={css.card}>Escala <button type="button" className={css.play} onClick={playScale} title={`tocar a escala (${SHORTCUTS.play.label})`}
              aria-label={playing === "escala" ? "parar" : "tocar a escala"}>{playing === "escala" ? "■" : "▶"}</button><ScaleArcs tonic={tonic} mode={mode} /></section>
        <Compare tonic={tonic} mode={mode} names={MODE_NAMES} />
      </div>
      <div className={css.center}>
        <section className={css.card}>
          <Circle tonic={tonic} mode={mode} chord={chord} extra={extra} onChange={changeKey}
            onChord={selectChord} onExtra={selectExtra} />
        </section>
        <section className={css.card}>
          Campo harmônico
          <div className={css.field}>
            {chords.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={chord === i} onClick={() => selectChord(i)}>
                <small>{c.numeral}</small><b>{c.name}</b><small>{roles?.[i] ?? "·"}</small>
              </button>
            ))}
          </div>
          <p className={css.legend}>{roles ? "T = tônica, S = subdominante, D = dominante" : "Funções T, S, D só em maior e menor natural."}</p>
          <div className={css.extra}>
            <div>Dominantes secundários<p>{secondaryDominantChords(tonic, mode).map((d) => {
              const role = `dominante de ${chords[d.target]?.name}`;
              return <button key={d.target} type="button" aria-pressed={extra?.role === role}
                onClick={() => selectExtra({ name: d.name, tones: d.tones, role })}>{d.name}→{chords[d.target]?.name}</button>;
            })}</p></div>
            <div>Empréstimo modal<p>{borrowedChords(tonic, mode).map((c) => {
              const role = `empréstimo ${c.numeral}`;
              return <button key={c.name} type="button" aria-pressed={extra?.role === role}
                onClick={() => selectExtra({ name: c.name, tones: c.tones, role })}>{c.name} · {c.numeral}</button>;
            })}</p></div>
          </div>
        </section>
      </div>
      <div className={css.right}>
        <section className={css.card}>
          <b>{current.name}</b> <button type="button" className={css.play} onClick={playChord} title={`tocar o acorde (${SHORTCUTS.play.label})`}
              aria-label={playing === "acorde" ? "parar" : "tocar o acorde"}>{playing === "acorde" ? "■" : "▶"}</button>
          <p>{extra ? extra.role : `${chords[chord ?? 0]?.numeral}${roles ? ` · ${{ T: "tônica", S: "subdominante", D: "dominante" }[roles[chord ?? 0] as "T" | "S" | "D"]}` : ""}`}</p>
          <p>Notas: {current.tones.map(name).join(" – ")}</p>
          <p>Graus: {current.tones.map((pc) => scale.indexOf(pc) + 1 || "fora").join(" – ")}</p>
        </section>
        <section className={css.card}>
          Formas no braço
          <label>afinação <select value={tuning} onChange={(e) => setTuning(e.target.value as keyof typeof TUNINGS)}>
            {Object.keys(TUNINGS).map((t) => <option key={t}>{t}</option>)}
          </select></label>
          <div className={css.chips}>
            {chordShapes(TUNINGS[tuning], current.tones[0] ?? 0, quality)
              .map((shape) => <ChordDiagram key={shape.name} {...shape} />)}
            {current.name.endsWith("7") && <span>Formas sem a 7ª.</span>}
            {quality === "+" && <span>Acorde aumentado: sem forma pronta.</span>}
          </div>
        </section>
      </div>
      <div className={css.full}>
      <section className={css.card}>
        <div className={css.bar}>
          <OptionGroup label="sistema" options={["todas", "CAGED", "3 por corda", "pentatônica"]} value={system}
            onChange={(v) => { setSystem(v); setPosition(v === "CAGED" ? "C" : "1"); setShow("escala"); }} />
          {positions.length > 0 && <OptionGroup label="posição" options={positions} value={position}
            onChange={(v) => { setPosition(v); setShow("escala"); }} />}
          <OptionGroup label="exibir" options={["escala", "tríade", "fundamental"]} value={show} onChange={setShow} />
          <OptionGroup label="rótulo" options={["grau", "nota"]} value={label} onChange={setLabel} />
          <button type="button" className={css.end} aria-pressed={compact} aria-label="visão de celular"
            title="visão de celular" onClick={() => setCompact(!compact)}>▯</button>
        </div>
        <div className={css.scroll}>
          <table className={compact ? `${css.neck} ${css.compact}` : css.neck}
            style={compact ? { maxWidth: (last - first + 1) * 80 + 24 } : undefined} aria-label="braço do violão">
            <tfoot><tr><th />{Array.from({ length: 16 }, (_, f) => shown(f) && <th key={f} className={region(f) ? css.region : undefined}>{f}</th>)}</tr></tfoot>
            <tbody>
              {fretboard(TUNINGS[tuning], scale, 15).reverse().map((frets, s) => (
                <tr key={s}><th aria-label={`corda ${s + 1}`}>{name(TUNINGS[tuning][5 - s]! % 12)}</th>{frets.filter((n) => shown(n.fret)).map(({ fret, pc, degree }) => (
                  <td key={fret} data-nut={fret === 0 || undefined} className={region(fret) ? css.region : undefined}>
                    {((s === 2 && [3, 5, 7, 9, 15].includes(fret)) || ((s === 1 || s === 3) && fret === 12)) &&
                      !visible(degree, pc, 5 - s, fret) && <i className={css.inlay} />}{visible(degree, pc, 5 - s, fret) && (
                    <span className={degree === 0 ? css.tonic : css.note} title={name(pc)} data-out={degree < 0 || undefined}
                      style={degree < 0 ? undefined : { background: DEGREE_COLORS[degree], color: degreeText(degree) }}>
                      {label === "grau" && degree >= 0 ? degree + 1 : name(pc)}
                    </span>
                  )}</td>
                ))}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.legend}>
          Graus: {scale.map((_, i) => <span key={i}><i style={{ background: DEGREE_COLORS[i] }} /> {i + 1} </span>)}· anel duplo = tônica.
          {show === "tríade" ? ` Acorde: ${current.name}. Contorno tracejado = fora da escala.` : ""}
        </p>
      </section>
      </div>
    </div>
  );
}
