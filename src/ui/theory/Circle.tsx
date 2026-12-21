import { useState } from "react";
import { fifthsIndex, majorAt, minorAt } from "../../core/theory/circle";
import { buildScale, diatonicChords, noteName, type Mode } from "../../core/theory/theory";
import css from "../app.module.css";

interface Props { tonic: number; mode: Mode; chord: number | null; onChange: (tonic: number, mode: Mode) => void }

const point = (i: number, r: number): [number, number] =>
  [150 + r * Math.sin((i * Math.PI) / 6), 150 - r * Math.cos((i * Math.PI) / 6)];

export function Circle({ tonic, mode, chord, onChange }: Props) {
  const [tonal, setTonal] = useState(false);
  const scale = buildScale(tonic, mode);
  const chords = diatonicChords(tonic, mode);

  const node = (key: string, i: number, r: number, text: string, active: boolean, onClick: () => void, mark = "") => {
    const [x, y] = point(i, r);
    return (
      <g key={key} className={active ? css.nodeOn : css.node} role="button" aria-label={`${text} ${mark}`} onClick={onClick}>
        <circle cx={x} cy={y} r={15} />
        <text x={x} y={y + (mark ? 0 : 4)}>{text}</text>
        {mark && <text x={x} y={y + 10} className={css.mark}>{mark}</text>}
      </g>
    );
  };

  const ringPosition = (i: number): [number, number] => {
    const c = chords[i];
    const minor = c?.name.endsWith("m") || c?.name.endsWith("°") || false;
    return point(fifthsIndex(c?.tones[0] ?? 0, minor), minor ? 92 : 128);
  };

  return (
    <div className={css.circle}>
      <label className={css.switch}>
        quintas <input type="checkbox" role="switch" checked={tonal} onChange={(e) => setTonal(e.target.checked)} /> tonal
      </label>
      <svg viewBox="0 0 300 300" aria-label={tonal ? "círculo tonal" : "círculo de quintas"}>
        {tonal ? (
          <>
            {scale.map((pc, i) => {
              const next = scale[(i + 1) % 7] ?? 0;
              const [x1, y1] = point(pc, 110);
              const [x2, y2] = point(next, 110);
              return <line key={pc} className={css.edge} x1={x1} y1={y1} x2={x2} y2={y2}
                strokeDasharray={(next - pc + 12) % 12 === 1 ? "5 4" : undefined} />;
            })}
            {Array.from({ length: 12 }, (_, pc) =>
              node(`p${pc}`, pc, 128, noteName(pc, tonic, mode), pc === tonic, () => onChange(pc, mode)))}
          </>
        ) : (
          <>
            {chord !== null && (
              <polygon className={css.edge} points={[chord, (chord + 2) % 7, (chord + 4) % 7]
                .map((i) => ringPosition(i).join(",")).join(" ")} />
            )}
            {[false, true].flatMap((minor) => Array.from({ length: 12 }, (_, i) => {
              const pc = minor ? minorAt(i) : majorAt(i);
              const nodeMode: Mode = minor ? "aeolian" : "ionian";
              const found = chords.find((c) => c.tones[0] === pc && /[m°]$/.test(c.name) === minor);
              return node(`${nodeMode}${i}`, i, minor ? 92 : 128,
                noteName(pc, pc, nodeMode) + (minor ? "m" : ""),
                pc === tonic && found === chords[0], () => onChange(pc, nodeMode), found?.numeral);
            }))}
          </>
        )}
      </svg>
    </div>
  );
}
