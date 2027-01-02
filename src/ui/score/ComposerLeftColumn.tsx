import { useEffect, useMemo, useState } from "react";
import type { Note, Score, Tuning } from "../../core/model/score";
import { chordEvents } from "../../services/audio";
import { analyzeMeasure, detectedKeySuggestions, nextChordSuggestions } from "../../core/theory/composition";
import {
  functions,
  keySignature,
  secondaryDominantChords,
  borrowedChords,
} from "../../core/theory/harmony";
import { MOODS } from "../../core/theory/moods";
import { parseKey } from "../../core/theory/parseKey";
import { PROGRESSIONS, resolveProgression, type Progression } from "../../core/theory/progressions";
import { buildScale, diatonicChords, noteName, type Mode } from "../../core/theory/theory";
import { chordShapes } from "../../core/theory/shapes";
import { ChordDiagram } from "../theory/ChordDiagram";
import { ScaleArcs } from "../theory/SidePanels";
import type { ExtraChord } from "../theory/ChordCircle";
import { usePlayback } from "../theory/usePlayback";
import { KeySignature } from "../shared/KeySignature";
import { ComposerCircle } from "./ComposerCircle";
import css from "../app.module.css";

type CircleView = "quintas" | "tonal" | "acordes";
type Tip = { kind: "key"; tonic: number; mode: Mode; reason: string } | { kind: "chord"; index: number } | null;

interface Props {
  score: Score;
  notes: readonly Note[];
  tuning: Tuning;
  capo: number;
  onOpenTuning: () => void;
  tonic: number;
  mode: Mode;
  onKeyChange: (tonic: number, mode: Mode) => void;
  selectedMeasures: ReadonlySet<number>;
}

const ACCIDENTALS: Record<"sharp" | "flat", string[]> = {
  sharp: "F♯ C♯ G♯ D♯ A♯ E♯ B♯".split(" "),
  flat: "B♭ E♭ A♭ D♭ G♭ C♭ F♭".split(" "),
};

function armature(tonic: number, mode: Mode) {
  const fifths = keySignature(tonic, mode);
  const count = Math.abs(fifths);
  const list = (fifths >= 0 ? ACCIDENTALS.sharp : ACCIDENTALS.flat).slice(0, count);
  const word = fifths > 0 ? (count > 1 ? "sustenidos" : "sustenido") : (count > 1 ? "bemóis" : "bemol");
  const text = count === 0 ? "nenhum acidente" : `${count} ${word}${list.length ? ` (${list.join(" ")})` : ""}`;
  return { fifths, text };
}

const MODE_LABELS: Record<Mode, string> = {
  ionian: "jônio (maior)", dorian: "dórico", phrygian: "frígio", lydian: "lídio",
  mixolydian: "mixolídio", aeolian: "eólio (menor)", locrian: "lócrio",
};

const MODE_SHORT: Record<Mode, string> = {
  ionian: "", dorian: "dórico", phrygian: "frígio", lydian: "lídio",
  mixolydian: "mixolídio", aeolian: "m", locrian: "lócrio",
};

function keyLabel(tonic: number, mode: Mode): string {
  const name = noteName(tonic, tonic, mode);
  const suffix = MODE_SHORT[mode];
  return suffix ? `${name} ${suffix}` : name;
}

const formatScore = (score: number): string => score.toFixed(2).replace(".", ",");

/** Coluna esquerda da Composição (item 7.11). */
export function ComposerLeftColumn({
  score, notes, tuning, capo, onOpenTuning, tonic, mode, onKeyChange, selectedMeasures,
}: Props) {
  const [view, setView] = useState<CircleView>("quintas");
  const [chord, setChord] = useState<number | null>(null);
  const [extra, setExtra] = useState<ExtraChord | null>(null);
  const [progression, setProgression] = useState<Progression | null>(null);
  const [nextActive, setNextActive] = useState(false);
  const [tip, setTip] = useState<Tip>(null);
  const [keyText, setKeyText] = useState("");
  const [keyError, setKeyError] = useState("");

  const scale = useMemo(() => buildScale(tonic, mode), [tonic, mode]);
  const chords = useMemo(() => diatonicChords(tonic, mode), [tonic, mode]);
  const roles = functions(mode);
  const suggestions = useMemo(
    () => detectedKeySuggestions(notes, tonic, mode),
    [notes, tonic, mode],
  );
  const { fifths, text: armatureText } = armature(tonic, mode);
  const previewKey = keyText.trim() ? parseKey(keyText) : null;

  const { playing, toggle, stop } = usePlayback();
  useEffect(() => stop, [tonic, mode, stop]);

  // Ao trocar o tom, limpa seleções locais dependentes do campo anterior.
  useEffect(() => {
    setChord(null);
    setExtra(null);
    setProgression(null);
  }, [tonic, mode]);

  const selectKey = (nextTonic: number, nextMode: Mode) => {
    onKeyChange(nextTonic, nextMode);
    setKeyText("");
    setKeyError("");
  };

  const selectChord = (index: number) => {
    setProgression(null);
    setChord((prev) => (prev === index ? null : index));
    setExtra(null);
    setNextActive(false);
  };

  const selectedSpan = useMemo(() => {
    if (selectedMeasures.size === 0) return undefined;
    const ranges = [...selectedMeasures]
      .map((i) => score.measures[i])
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => [m.start, m.start + m.duration] as const);
    if (ranges.length === 0) return undefined;
    const start = Math.min(...ranges.map(([s]) => s));
    const end = Math.max(...ranges.map(([, e]) => e));
    return { start, duration: end - start };
  }, [score, selectedMeasures]);

  const selectedNotes = useMemo(() => {
    if (!selectedSpan) return [];
    const end = selectedSpan.start + selectedSpan.duration;
    return notes.filter((n) => n.start < end && n.start + n.duration > selectedSpan.start);
  }, [notes, selectedSpan]);

  const analysis = useMemo(
    () => (selectedSpan ? analyzeMeasure(selectedNotes, tonic, mode, selectedSpan) : null),
    [selectedNotes, tonic, mode, selectedSpan],
  );
  const bestSuggestion = analysis?.suggestions[0];

  const canNext = selectedMeasures.size === 1 && bestSuggestion != null;
  const nextView = nextActive && canNext && bestSuggestion
    ? {
        origin: { name: bestSuggestion.name, tones: bestSuggestion.tones },
        candidates: nextChordSuggestions(tonic, mode, bestSuggestion),
      }
    : null;

  const progressionView = progression
    ? {
        label: progression.id,
        chords: resolveProgression(tonic, mode, progression).map((c) => ({
          name: c.name, tones: c.tones, numeral: c.numeral,
        })),
      }
    : null;

  const measureView = analysis
    ? { chordIndex: analysis.chordIndex, notes: analysis.notes }
    : null;

  const bpm = score.tempos[0]?.bpm ?? 90;
  const playProgression = (p: Progression) => {
    const resolved = resolveProgression(tonic, mode, p);
    const events = resolved.flatMap((c, i) =>
      chordEvents(c.tones).map((e) => ({ ...e, tick: e.tick + i * 1920 })));
    toggle(p.id, events, bpm);
  };

  const hintChord = tip?.kind === "chord" ? chords[tip.index] : null;
  const hintKey = previewKey
    ? { ...previewKey, reason: "armadura do tom digitado" }
    : tip?.kind === "key"
      ? { tonic: tip.tonic, mode: tip.mode, reason: tip.reason }
      : null;
  const hintChordShape = hintChord
    ? chordShapes(tuning.strings, hintChord.tones[0] ?? 0, /(m|°|\+)7?$/.exec(hintChord.name)?.[1] ?? "", capo)[0]
    : null;

  const measure = score.measures[0];
  const timeSignature = measure ? `${measure.timeSignature[0]}/${measure.timeSignature[1]}` : "—";

  return (
    <div className={css.leftColumn}>
      <section className={css.card}>
        <h2 className={css.panelTitle}>Visão geral</h2>
        <p>{score.measures.length} compassos · {timeSignature} · {bpm} BPM</p>
        <button type="button" className={css.tuningLink} onClick={onOpenTuning}
          aria-label="abrir painel de afinação e capo">
          Afinação: {tuning.name} · capo {capo}
        </button>
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Tom</h2>
        <div className={css.chips}>
          {suggestions.map((k) => (
            <button key={`${k.tonic}-${k.mode}-${k.reason}`} type="button"
              aria-pressed={k.tonic === tonic && k.mode === mode}
              onMouseEnter={() => setTip({ kind: "key", ...k })}
              onMouseLeave={() => setTip(null)}
              onFocus={() => setTip({ kind: "key", ...k })}
              onBlur={() => setTip(null)}
              onClick={() => selectKey(k.tonic, k.mode)}>
              {keyLabel(k.tonic, k.mode)}
            </button>
          ))}
        </div>
        <label className={css.keyInputLabel}>
          outro tom
          <input className={css.input} value={keyText} placeholder="ex.: Ré dórico ..."
            onChange={(e) => { setKeyText(e.target.value); setKeyError(""); setTip(null); }}
            onKeyDown={(e) => {
              if (e.code !== "Enter") return;
              const parsed = parseKey(keyText);
              if (!parsed) {
                setKeyError("Não reconhecido. Tente “Ré dórico”.");
                return;
              }
              selectKey(parsed.tonic, parsed.mode);
            }} />
        </label>
        {keyError && <p role="alert">{keyError}</p>}
        <div className={css.composerHint}>
          {hintKey ? (
            <>
              <KeySignature value={keySignature(hintKey.tonic, hintKey.mode)} />
              <div>
                <b>{keyLabel(hintKey.tonic, hintKey.mode)}</b> — {MODE_LABELS[hintKey.mode]}
                <br />
                {armature(hintKey.tonic, hintKey.mode).text} · {hintKey.reason}
                <br />
                {MOODS[hintKey.mode]}
              </div>
            </>
          ) : (
            <>
              <KeySignature value={fifths} />
              <div>{armatureText} · {MOODS[mode]}</div>
            </>
          )}
        </div>
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Círculo</h2>
        <ComposerCircle
          tonic={tonic}
          mode={mode}
          view={view}
          onView={(v) => { setView(v); }}
          chord={chord}
          extra={extra}
          onKeyChange={selectKey}
          onChord={selectChord}
          onExtra={(c) => { setProgression(null); setChord(null); setExtra(c); setNextActive(false); }}
          progression={progressionView}
          next={nextView}
          nextActive={nextActive}
          canNext={canNext}
          onToggleNext={() => setNextActive((v) => {
            const next = !v;
            if (next) { setProgression(null); setChord(null); setExtra(null); }
            return next;
          })}
          measure={measureView}
        />
        {nextView && (
          <div className={css.suggestionPanel}>
            <p className={css.suggestionTitle}>Próximos acordes de {nextView.origin.name}</p>
            <ol className={css.suggestionList} aria-label="Próximos acordes">
              {nextView.candidates.map((c) => (
                <li key={c.name}>
                  <b>{c.name}</b>{" "}
                  <span>{c.reason}</span>{" "}
                  <span>· pontuação {formatScore(c.score)}</span>{" "}
                  <span>· função {c.function ?? "—"}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {!nextView && !progressionView && chord === null && extra === null && analysis && (
          <div className={css.suggestionPanel}>
            <p className={css.suggestionTitle}>Acordes do compasso</p>
            {analysis.suggestions.length > 0 ? (
              <ol className={css.suggestionList} aria-label="Acordes do compasso">
                {analysis.suggestions.map((c) => (
                  <li key={c.name}>
                    <b>{c.name}</b>{" "}
                    <span>{c.numeral} · {c.reason}</span>{" "}
                    <span>· pontuação {formatScore(c.score)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={css.legend}>Sem acorde reconhecido.</p>
            )}
          </div>
        )}
        {extra && <p className={css.legend}>{extra.name}: {extra.role}</p>}
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Escala</h2>
        <ScaleArcs tonic={tonic} mode={mode} />
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Campo harmônico</h2>
        <div className={css.field}>
          {chords.map((c, i) => (
            <button key={c.name} type="button" aria-pressed={chord === i}
              onMouseEnter={() => setTip({ kind: "chord", index: i })}
              onMouseLeave={() => setTip(null)}
              onFocus={() => setTip({ kind: "chord", index: i })}
              onBlur={() => setTip(null)}
              onClick={() => selectChord(i)}>
              <small>{c.numeral}</small>
              <b>{c.name}</b>
              <small>{roles?.[i] ?? "·"}</small>
            </button>
          ))}
        </div>
        <div className={css.composerHint}>
          {hintChord ? (
            <>
              {hintChordShape && <ChordDiagram {...hintChordShape} />}
              <div>
                <b>{hintChord.name}</b> · grau {hintChord.numeral}
                <br />
                Notas: {hintChord.tones.map((pc) => noteName(pc, tonic, mode)).join(" – ")}
                <br />
                Clique para ver no círculo.
              </div>
            </>
          ) : (
            <div>{roles
              ? "T = tônica, S = subdominante, D = dominante. Passe o cursor num acorde para ver o diagrama."
              : "Funções T, S, D só em maior e menor natural."}</div>
          )}
        </div>
        <details className={css.extraBox}>
          <summary>Dominantes e empréstimo</summary>
          <div className={css.extraList}>
            <b>Dominantes secundários</b>
            <p>{secondaryDominantChords(tonic, mode).map((d) => (
              <button key={d.target} type="button"
                aria-pressed={extra?.role === `dominante de ${chords[d.target]?.name}`}
                onClick={() => {
                  setProgression(null);
                  setChord(null);
                  setNextActive(false);
                  setExtra({ name: d.name, tones: d.tones, role: `dominante de ${chords[d.target]?.name}` });
                }}>{d.name}→{chords[d.target]?.name}</button>
            ))}</p>
            <b>Empréstimo modal</b>
            <p>{borrowedChords(tonic, mode).map((c) => (
              <button key={c.name} type="button"
                aria-pressed={extra?.role === `empréstimo ${c.numeral}`}
                onClick={() => {
                  setProgression(null);
                  setChord(null);
                  setNextActive(false);
                  setExtra({ name: c.name, tones: c.tones, role: `empréstimo ${c.numeral}` });
                }}>{c.name} · {c.numeral}</button>
            ))}</p>
          </div>
        </details>
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Progressões</h2>
        <ul className={css.progressions}>
          {PROGRESSIONS.map((p) => {
            const resolved = resolveProgression(tonic, mode, p);
            return (
              <li key={p.id}>
                <button type="button" className={css.playSmall}
                  aria-label={playing === p.id ? `parar ${p.id}` : `tocar ${p.id}`}
                  onClick={() => playProgression(p)}>
                  {playing === p.id ? "■" : "▶"}
                </button>
                <button type="button" aria-pressed={progression?.id === p.id}
                  onClick={() => {
                    setChord(null);
                    setExtra(null);
                    setNextActive(false);
                    setProgression((prev) => (prev?.id === p.id ? null : p));
                  }}>
                  <span>{p.id}</span> <small>{resolved.map((c) => c.name).join(" – ")}</small>
                </button>
              </li>
            );
          })}
        </ul>
        <p className={css.legend}>Clique numa progressão para vê-la no círculo; ▶ toca o arpejo dos acordes.</p>
      </section>
      <p className={css.srOnly} aria-live="polite">
        Escala de {keyLabel(tonic, mode)}: {scale.map((pc) => noteName(pc, tonic, mode)).join(", ")}
      </p>
    </div>
  );
}
