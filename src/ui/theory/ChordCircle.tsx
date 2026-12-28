import { useState, type ReactNode } from "react";
import { fifthsIndex } from "../../core/theory/circle";
import { borrowedChords, secondaryDominantChords } from "../../core/theory/harmony";
import { diatonicChords, type Mode } from "../../core/theory/theory";
import { OptionGroup } from "../shared/OptionGroup";
import css from "../app.module.css";

export interface ExtraChord { name: string; tones: number[]; role: string }
interface Props {
  tonic: number; mode: Mode; chord: number | null; extra: ExtraChord | null;
  onChord: (i: number) => void; onExtra: (c: ExtraChord) => void;
  /** Sobreposição no mesmo SVG (ex.: notas do compasso selecionado). */
  overlay?: ReactNode;
  /** Substitui a legenda padrão quando informada. */
  legend?: string;
}

/** Maiores no anel externo; menores e diminutos no interno. */
function place(name: string, root: number): [number, number] {
  const minor = /[m°]$/.test(name);
  const i = fifthsIndex(root, minor);
  const r = minor ? 80 : 122;
  return [150 + r * Math.sin((i * Math.PI) / 6), 150 - r * Math.cos((i * Math.PI) / 6)];
}

export function ChordCircle({ tonic, mode, chord, extra, onChord, onExtra, overlay, legend }: Props) {
  const [layer, setLayer] = useState<"todos" | "campo" | "empréstimo" | "dominantes">("todos");
  const field = diatonicChords(tonic, mode);
  const show = (l: typeof layer) => layer === "todos" || layer === l;

  const node = (name: string, root: number, note: string, className: string, onClick: () => void) => {
    const [x, y] = place(name, root);
    return (
      <g key={name + note} className={`${css.node} ${className}`} role="button" aria-label={`${name} ${note}`} onClick={onClick}>
        <circle cx={x} cy={y} r={17} />
        <text x={x} y={y}>{name}</text>
        <text x={x} y={y + 11} className={css.mark}>{note}</text>
      </g>
    );
  };

  return (
    <>
      <OptionGroup label="mostrar" options={["todos", "campo", "empréstimo", "dominantes"]} value={layer} onChange={setLayer} />
      <svg viewBox="-10 -10 320 320" aria-label="círculo de acordes">
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8z" className={css.head} />
          </marker>
        </defs>
        {field.map((c, i) => node(c.name, c.tones[0] ?? 0, c.numeral,
          [i === 0 ? css.tonicNode : css.inField, i === chord ? css.chosen : ""].join(" "), () => onChord(i)))}
        {show("empréstimo") && borrowedChords(tonic, mode).map((c) => {
          const role = `empréstimo ${c.numeral}`;
          return node(c.name, c.tones[0] ?? 0, c.numeral,
            `${css.borrowed} ${extra?.role === role ? css.chosen : ""}`, () => onExtra({ name: c.name, tones: c.tones, role }));
        })}
        {show("dominantes") && secondaryDominantChords(tonic, mode).map((d) => {
          const target = field[d.target]!;
          const role = `dominante de ${target.name}`;
          const [x1, y1] = place("", d.tones[0] ?? 0);
          const [x2, y2] = place(target.name, target.tones[0] ?? 0);
          const length = Math.hypot(x2 - x1, y2 - y1);
          const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
          const [mx, my] = [x1 + ux * length * 0.42, y1 + uy * length * 0.42];
          return (
            <g key={role} className={`${css.dominant} ${extra?.role === role ? css.chosen : ""}`} role="button"
              aria-label={`${d.name}, ${role}`} onClick={() => onExtra({ name: d.name, tones: d.tones, role })}>
              <line x1={x1 + ux * 18} y1={y1 + uy * 18} x2={x2 - ux * 19} y2={y2 - uy * 19} markerEnd="url(#arrow)" />
              <circle cx={x1 + ux * 18} cy={y1 + uy * 18} r="3" className={css.head} />
              <rect x={mx - 14} y={my - 7} width="28" height="14" rx="4" />
              <text x={mx} y={my + 4}>{d.name}</text>
            </g>
          );
        })}
        {overlay}
      </svg>
      <p className={css.legend}>{legend ?? "Preenchido = campo; tracejado = empréstimo; seta = dominante secundário. Clique para ver no braço."}</p>
    </>
  );
}
