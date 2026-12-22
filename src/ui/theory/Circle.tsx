import { useState } from "react";
import { chordPositions, majorAt, minorAt } from "../../core/theory/circle";
import { keySignature } from "../../core/theory/harmony";
import { MOODS } from "../../core/theory/moods";
import { buildScale, diatonicChords, noteName, type Mode } from "../../core/theory/theory";
import { OptionGroup } from "../shared/OptionGroup";
import { ChordCircle, type ExtraChord } from "./ChordCircle";
import css from "../app.module.css";

interface Props {
  tonic: number; mode: Mode; chord: number | null; extra: ExtraChord | null;
  onChange: (tonic: number, mode: Mode) => void; onChord: (i: number) => void; onExtra: (c: ExtraChord) => void;
}

const INTERVALS = ["uníssono", "2ª menor", "2ª maior", "3ª menor", "3ª maior", "4ª justa", "trítono",
  "5ª justa", "6ª menor", "6ª maior", "7ª menor", "7ª maior"];
const point = (i: number, r: number): [number, number] =>
  [150 + r * Math.sin((i * Math.PI) / 6), 150 - r * Math.cos((i * Math.PI) / 6)];

export function Circle({ tonic, mode, chord, extra, onChange, onChord, onExtra }: Props) {
  const [view, setView] = useState<"quintas" | "tonal" | "acordes">("quintas");
  const tonal = view === "tonal";
  const [tip, setTip] = useState("");
  const scale = buildScale(tonic, mode);
  const chords = diatonicChords(tonic, mode);
  const selected = chord === null ? undefined : chords[chord];

  const node = (key: string, i: number, r: number, text: string, state: string, degree: string, offset: number,
    hint: string, onClick: () => void) => {
    const [x, y] = point(i, r);
    const [dx, dy] = point(i, r + offset);
    return (
      <g key={key} className={`${css.node} ${state}`} role="button" aria-label={`${text} ${degree}`} onClick={onClick}
        onMouseEnter={() => setTip(hint)} onMouseLeave={() => setTip("")}>
        <circle cx={x} cy={y} r={12} />
        <text x={x} y={y + 4}>{text}</text>
        {degree && <text x={dx} y={dy + 3} className={css.mark}>{degree}</text>}
      </g>
    );
  };

  const triangle = selected && (
    <polygon className={css.edge} points={chordPositions(selected.tones, tonal)
      .map((i) => point(i, tonal ? 106 : 118).join(",")).join(" ")} />
  );

  return (
    <div className={css.circle}>
      <div className={css.views}>
        <OptionGroup label="vista" options={["quintas", "tonal", "acordes"]} value={view}
          onChange={(v) => { setView(v); setTip(""); }} />
      </div>
      {view === "acordes" ? (
        <ChordCircle tonic={tonic} mode={mode} chord={chord} extra={extra} onChord={onChord} onExtra={onExtra} />
      ) : (<>
      <svg viewBox="-10 -10 320 320" aria-label={tonal ? "círculo tonal" : "círculo de quintas"}>
        {triangle}
        {tonal ? (
          <>
            {scale.map((pc, i) => {
              const next = scale[(i + 1) % 7] ?? 0;
              const [x1, y1] = point(pc, 106);
              const [x2, y2] = point(next, 106);
              return <line key={pc} className={css.edge} x1={x1} y1={y1} x2={x2} y2={y2}
                strokeDasharray={(next - pc + 12) % 12 === 1 ? "5 4" : undefined} />;
            })}
            {Array.from({ length: 12 }, (_, pc) => {
              const degree = scale.indexOf(pc);
              const semitones = (pc - tonic + 12) % 12;
              return node(`p${pc}`, pc, 118, noteName(pc, tonic, mode),
                pc === tonic ? css.tonicNode! : degree >= 0 ? css.inField! : "", chords[degree]?.numeral ?? "", 24,
                `${noteName(pc, tonic, mode)}: ${semitones} semitons acima da tônica (${INTERVALS[semitones]})`,
                () => onChange(pc, mode));
            })}
          </>
        ) : (
          [false, true].flatMap((minor) => Array.from({ length: 12 }, (_, i) => {
            const pc = minor ? minorAt(i) : majorAt(i);
            const nodeMode: Mode = minor ? "aeolian" : "ionian";
            const degree = chords.findIndex((c) => c.tones[0] === pc && /[m°]$/.test(c.name) === minor);
            const state = [degree === 0 ? css.tonicNode : degree > 0 ? css.inField : "",
              degree >= 0 && degree === chord ? css.chosen : ""].join(" ");
            const name = noteName(pc, pc, nodeMode);
            const n = Math.abs(keySignature(pc, nodeMode));
            const sign = n === 0 ? "sem acidentes" : `${n} ${keySignature(pc, nodeMode) > 0 ? "♯" : "♭"} na armadura`;
            return node(`${nodeMode}${i}`, i, minor ? 80 : 118, minor ? name.toLowerCase() : name, state,
              chords[degree]?.numeral ?? "", minor ? -22 : 24,
              `${name} ${minor ? "menor" : "maior"}: ${sign}. ${MOODS[nodeMode]}`, () => onChange(pc, nodeMode));
          }))
        )}
      </svg>
      <p className={css.legend} aria-live="polite">{tip || (tonal
        ? "Clique numa nota para trocar a tônica. Linha cheia = tom, tracejada = semitom."
        : "Clique numa tonalidade para trocá-la. Os graus marcam os acordes do campo harmônico.")}</p>
      </>)}
    </div>
  );
}
