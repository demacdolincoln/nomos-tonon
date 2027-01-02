import { useState, type ReactNode } from "react";
import { chordPositions, majorAt, minorAt } from "../../core/theory/circle";
import type { ChordSuggestion, MeasureNoteSummary, NextChord } from "../../core/theory/composition";
import { keySignature } from "../../core/theory/harmony";
import { MOODS } from "../../core/theory/moods";
import { buildScale, diatonicChords, noteName, type Mode } from "../../core/theory/theory";
import { ChordCircle, type ExtraChord } from "../theory/ChordCircle";
import { OptionGroup } from "../shared/OptionGroup";
import { formatScore } from "../shared/format";
import css from "../app.module.css";

export interface ProgressionView {
  label: string;
  chords: { name: string; tones: number[]; numeral: string }[];
}

export interface NextView {
  origin: { name: string; tones: number[] };
  candidates: NextChord[];
}

export interface MeasureView {
  chordIndex: number | null;
  notes: MeasureNoteSummary[];
  suggestions?: ChordSuggestion[];
}

const nextTip = (c: NextChord): string =>
  `${c.name}: ${c.reason} · pontuação ${formatScore(c.score)}${c.function ? ` · função ${c.function}` : ""}`;
const nextLegend = (c: NextChord): string =>
  `${c.name} (${c.reason}, ${formatScore(c.score)}${c.function ? `, ${c.function}` : ""})`;

interface Props {
  tonic: number;
  mode: Mode;
  view: "quintas" | "tonal" | "acordes";
  onView: (v: "quintas" | "tonal" | "acordes") => void;
  chord: number | null;
  extra: ExtraChord | null;
  onKeyChange: (tonic: number, mode: Mode) => void;
  onChord: (i: number) => void;
  onExtra: (c: ExtraChord) => void;
  progression: ProgressionView | null;
  next: NextView | null;
  nextActive: boolean;
  canNext: boolean;
  onToggleNext: () => void;
  measure: MeasureView | null;
}

const INTERVALS = ["uníssono", "2ª menor", "2ª maior", "3ª menor", "3ª maior", "4ª justa", "trítono",
  "5ª justa", "6ª menor", "6ª maior", "7ª menor", "7ª maior"];
const point = (i: number, r: number): [number, number] =>
  [150 + r * Math.sin((i * Math.PI) / 6), 150 - r * Math.cos((i * Math.PI) / 6)];
const ring = (i: number, n: number, r: number): [number, number] =>
  [150 + r * Math.sin((2 * Math.PI * i) / n), 150 - r * Math.cos((2 * Math.PI * i) / n)];

export function ComposerCircle({
  tonic, mode, view, onView, chord, extra, onKeyChange, onChord, onExtra,
  progression, next, nextActive, canNext, onToggleNext, measure,
}: Props) {
  const [tip, setTip] = useState("");
  const scale = buildScale(tonic, mode);
  const chords = diatonicChords(tonic, mode);
  const selected = chord === null ? undefined : chords[chord];
  const tonal = view === "tonal";

  const hasChordState = chord !== null || extra !== null;
  const stateLabel = progression ? "progressão"
    : hasChordState ? "acorde"
    : next && nextActive ? "próximos acordes"
    : measure ? "compasso"
    : "tom";

  const node = (
    key: string, i: number, r: number, text: string, className: string,
    hint: string, onClick: () => void, degree = "", offset = 24,
  ) => {
    const [x, y] = point(i, r);
    const [dx, dy] = point(i, r + offset);
    return (
      <g key={key} className={`${css.node} ${className}`} role="button"
        aria-label={`${text} ${degree}`.trim()} onClick={onClick}
        onMouseEnter={() => setTip(hint)} onMouseLeave={() => setTip("")}
        onFocus={() => setTip(hint)} onBlur={() => setTip("")}>
        <circle cx={x} cy={y} r={12} />
        <text x={x} y={y + 4}>{text}</text>
        {degree && <text x={dx} y={dy + 3} className={css.mark}>{degree}</text>}
      </g>
    );
  };

  const triangle = (tones: number[] | undefined, isTonal: boolean) => tones && (
    <polygon className={css.edge} points={chordPositions(tones, isTonal)
      .map((i) => point(i, isTonal ? 106 : 118).join(",")).join(" ")} />
  );

  const renderNormal = (highlight: number | null, overlay?: ReactNode, legend?: string) => {
    if (view === "acordes") {
      return (
        <ChordCircle tonic={tonic} mode={mode} chord={highlight} extra={extra}
          onChord={onChord} onExtra={onExtra} overlay={overlay} legend={legend} />
      );
    }
    const selectedChord = highlight === null ? undefined : chords[highlight];
    return (
      <>
        <svg viewBox="-10 -10 320 320" aria-label={tonal ? "círculo tonal" : "círculo de quintas"}>
          {triangle(extra?.tones ?? selectedChord?.tones, tonal)}
          {tonal ? (
            <>
              {scale.map((pc, i) => {
                const nextPc = scale[(i + 1) % 7] ?? 0;
                const [x1, y1] = point(pc, 106);
                const [x2, y2] = point(nextPc, 106);
                return <line key={pc} className={css.edge} x1={x1} y1={y1} x2={x2} y2={y2}
                  strokeDasharray={(nextPc - pc + 12) % 12 === 1 ? "5 4" : undefined} />;
              })}
              {Array.from({ length: 12 }, (_, pc) => {
                const degree = scale.indexOf(pc);
                const semitones = (pc - tonic + 12) % 12;
                return node(`p${pc}`, pc, 118, noteName(pc, tonic, mode),
                  pc === tonic ? css.tonicNode! : degree >= 0 ? css.inField! : "",
                  `${noteName(pc, tonic, mode)}: ${semitones} semitons acima da tônica (${INTERVALS[semitones]})`,
                  () => onKeyChange(pc, mode), chords[degree]?.numeral ?? "");
              })}
            </>
          ) : (
            [false, true].flatMap((minor) => Array.from({ length: 12 }, (_, i) => {
              const pc = minor ? minorAt(i) : majorAt(i);
              const nodeMode: Mode = minor ? "aeolian" : "ionian";
              const degree = chords.findIndex((c) => c.tones[0] === pc && /[m°]$/.test(c.name) === minor);
              const chosen = extra
                ? extra.tones[0] === pc && /[m°]$/.test(extra.name) === minor
                : degree >= 0 && degree === highlight;
              const state = [degree === 0 ? css.tonicNode : degree > 0 ? css.inField : "",
                chosen ? css.chosen : ""].join(" ");
              const name = noteName(pc, pc, nodeMode);
              const n = Math.abs(keySignature(pc, nodeMode));
              const sign = n === 0 ? "sem acidentes" : `${n} ${keySignature(pc, nodeMode) > 0 ? "♯" : "♭"} na armadura`;
              return node(`${nodeMode}${i}`, i, minor ? 80 : 118, minor ? name.toLowerCase() : name, state,
                `${name} ${minor ? "menor" : "maior"}: ${sign}. ${MOODS[nodeMode]}`,
                () => onKeyChange(pc, nodeMode), chords[degree]?.numeral ?? "", minor ? -22 : 24);
            }))
          )}
          {overlay}
        </svg>
        <p className={css.legend} aria-live="polite">{legend ?? (tip || (tonal
          ? "Clique numa nota para trocar a tônica. Linha cheia = tom, tracejada = semitom."
          : "Clique numa tonalidade para trocá-la."))}</p>
      </>
    );
  };

  if (progression && progression.chords.length > 0) {
    const list = progression.chords;
    return (
      <div className={css.composerCircle}>
        <div className={css.circleHead}>
          <OptionGroup label="vista" options={["quintas", "tonal", "acordes"]} value={view}
            onChange={(v) => onView(v)} />
          <NextButton active={nextActive} canNext={canNext} onClick={onToggleNext} />
        </div>
        <svg viewBox="-10 -10 320 320" aria-label={`progressão ${progression.label}`}>
          <defs>
            <marker id="comp-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L8 4L0 8z" className={css.head} />
            </marker>
          </defs>
          {list.map((c, i) => {
            const [x1, y1] = ring(i, list.length, 96);
            const [x2, y2] = ring((i + 1) % list.length, list.length, 96);
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            return (
              <line key={`a${i}`} x1={x1 + ux * 20} y1={y1 + uy * 20}
                x2={x2 - ux * 22} y2={y2 - uy * 22} className={css.edge}
                markerEnd="url(#comp-arrow)" />
            );
          })}
          {list.map((c, i) => {
            const [x, y] = ring(i, list.length, 96);
            return (
              <g key={`${c.name}-${i}`} className={`${css.node} ${css.inField}`}>
                <circle cx={x} cy={y} r={18} />
                <text x={x} y={y}>{c.name}</text>
                <text x={x} y={y + 11} className={css.mark}>{i + 1}</text>
              </g>
            );
          })}
        </svg>
        <p className={css.legend}>Progressão: {progression.label} · {list.map((c, i) => `${i + 1}. ${c.name}`).join("  ")}</p>
      </div>
    );
  }

  if (next && nextActive && !hasChordState) {
    return (
      <div className={css.composerCircle}>
        <div className={css.circleHead}>
          <OptionGroup label="vista" options={["quintas", "tonal", "acordes"]} value={view}
            onChange={(v) => onView(v)} />
          <NextButton active={nextActive} canNext={canNext} onClick={onToggleNext} />
        </div>
        <svg viewBox="-10 -10 320 320" aria-label="próximos acordes">
          <defs>
            <marker id="comp-dash-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L8 4L0 8z" className={css.head} />
            </marker>
          </defs>
          {next.candidates.map((_, i) => {
            const [x, y] = ring(i, next.candidates.length, 100);
            const dx = x - 150;
            const dy = y - 150;
            const len = Math.hypot(dx, dy) || 1;
            return (
              <line key={i} x1={150 + (dx / len) * 26} y1={150 + (dy / len) * 26}
                x2={x - (dx / len) * 22} y2={y - (dy / len) * 22}
                className={css.edge} strokeDasharray="5 4" markerEnd="url(#comp-dash-arrow)" />
            );
          })}
          <g className={`${css.node} ${css.tonicNode}`}>
            <circle cx={150} cy={150} r={22} />
            <text x={150} y={154}>{next.origin.name}</text>
          </g>
          {next.candidates.map((c, i) => {
            const [x, y] = ring(i, next.candidates.length, 100);
            return (
              <g key={c.name} className={`${css.node} ${css.inField}`} role="button"
                aria-label={nextTip(c)}
                onMouseEnter={() => setTip(nextTip(c))} onMouseLeave={() => setTip("")}
                onFocus={() => setTip(nextTip(c))} onBlur={() => setTip("")}>
                <circle cx={x} cy={y} r={18} />
                <text x={x} y={y}>{c.name}</text>
              </g>
            );
          })}
        </svg>
        <p className={css.legend} aria-live="polite">
          {tip || `Próximos acordes de ${next.origin.name}: ${next.candidates.map(nextLegend).join("; ")}`}
        </p>
      </div>
    );
  }

  if (measure && !hasChordState) {
    const chordForMeasure = measure.suggestions?.[0]
      ?? (measure.chordIndex === null ? undefined : chords[measure.chordIndex]);
    const notes = measure.notes;
    const overlay = (
      <g>
        {notes.map((n, i) => {
          const [x, y] = ring(i, Math.max(notes.length, 1), 55);
          const r = 5 + Math.min(n.count, 6) * 1.8;
          const name = noteName(n.pc, tonic, mode);
          const voice2 = n.voices.includes(2);
          const className = [
            voice2 ? css.compVoice2 : css.compVoice1,
            n.inScale ? "" : css.compOutScale,
          ].join(" ");
          return (
            <g key={n.pc} onMouseEnter={() => setTip(`${name}: ${n.count} nota(s), voz ${n.voices.join(" e ")}${n.inScale ? "" : " (fora da escala)"}`)}
              onMouseLeave={() => setTip("")}>
              {voice2 ? (
                <rect className={className} x={x - r} y={y - r} width={r * 2} height={r * 2} rx={2} />
              ) : (
                <circle className={className} cx={x} cy={y} r={r} />
              )}
              <text x={x} y={y + 3} className={css.compNoteLabel}>{name}</text>
            </g>
          );
        })}
      </g>
    );
    const legend = tip || (chordForMeasure ? `Acorde do compasso: ${chordForMeasure.name}. ` : "Sem acorde reconhecido. ") +
      "Tamanho = frequência · círculo = voz 1, quadrado = voz 2 · tracejado = fora da escala.";
    return (
      <div className={css.composerCircle}>
        <div className={css.circleHead}>
          <OptionGroup label="vista" options={["quintas", "tonal", "acordes"]} value={view}
            onChange={(v) => onView(v)} />
          <NextButton active={nextActive} canNext={canNext} onClick={onToggleNext} />
        </div>
        {renderNormal(measure.chordIndex, overlay, legend)}
      </div>
    );
  }

  return (
    <div className={css.composerCircle}>
      <div className={css.circleHead}>
        <OptionGroup label="vista" options={["quintas", "tonal", "acordes"]} value={view}
          onChange={(v) => onView(v)} />
        <NextButton active={nextActive} canNext={canNext} onClick={onToggleNext} />
      </div>
      {renderNormal(extra ? null : chord)}
      {selected && (
        <p className={css.legend}>Acorde: {selected.name} · notas {selected.tones.map((pc) => noteName(pc, tonic, mode)).join(" – ")}</p>
      )}
      {extra && <p className={css.legend}>{extra.name}: {extra.role}</p>}
      <p className={css.srOnly} aria-live="polite">Estado do círculo: {stateLabel}</p>
    </div>
  );
}

function NextButton({ active, canNext, onClick }: { active: boolean; canNext: boolean; onClick: () => void }) {
  return (
    <button type="button" className={css.iconButton} aria-pressed={active} disabled={!canNext}
      aria-label="próximos acordes" title={canNext ? "próximos acordes do compasso selecionado" : "selecione um compasso para ver próximos acordes"}
      onClick={canNext ? onClick : undefined}>
      <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M4 3v5a2 2 0 0 0 2 2h6" />
        <path d="M4 13V8" />
        <path d="M10 8l2 2-2 2" />
        <circle cx="4" cy="3" r="1.4" fill="currentColor" />
        <circle cx="4" cy="13" r="1.4" fill="currentColor" />
      </svg>
    </button>
  );
}
