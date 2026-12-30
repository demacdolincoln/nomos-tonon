import { useMemo } from "react";
import type { FingeringSpot, ChordShape } from "../../core/fingering/alternatives";
import type { Note, Tuning } from "../../core/model/score";
import { analyzeMeasure, measureDifficulty, noteScaleInfo } from "../../core/theory/composition";
import { chordShapes } from "../../core/theory/shapes";
import { diatonicChords, type Mode } from "../../core/theory/theory";
import { ChordDiagram, type ChordFret } from "../theory/ChordDiagram";
import css from "../app.module.css";

interface Props {
  tonic: number;
  mode: Mode;
  tuning: Tuning;
  capo: number;
  current: Note | null;
  selectedMeasures: ReadonlySet<number>;
  alternatives: readonly FingeringSpot[];
  measureIndex: number;
  measureNotes: readonly Note[];
  pendingNote: FingeringSpot | null;
  onPendingNote: (spot: FingeringSpot | null) => void;
  onChooseNote: (spot?: FingeringSpot) => void;
  pendingShape: ChordShape | null;
  onPendingShape: (shape: ChordShape | null) => void;
  onApplyShape: (shape: ChordShape) => void;
}

const sameSpot = (a: FingeringSpot | null, b: FingeringSpot): boolean =>
  a !== null && a.string === b.string && a.fret === b.fret;

function singleNoteFrets(spot: FingeringSpot): ChordFret[] {
  return Array.from({ length: 6 }, (_, i) => (6 - i === spot.string ? spot.fret : null));
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width={13} height={13} aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

function CancelIcon() {
  return (
    <svg viewBox="0 0 16 16" width={13} height={13} aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

/** Coluna direita da Composição (item 7.12): nota, alternativas, acorde do compasso e dificuldade. */
export function ComposerRightColumn({
  tonic, mode, tuning, capo, current, selectedMeasures, alternatives,
  measureIndex, measureNotes, pendingNote, onPendingNote, onChooseNote,
  pendingShape, onPendingShape, onApplyShape,
}: Props) {
  const active = current !== null || selectedMeasures.size > 0;
  const measureNumber = measureIndex >= 0 ? measureIndex + 1 : null;
  const info = useMemo(
    () => (current ? noteScaleInfo(current.pitch, tonic, mode) : null),
    [current, tonic, mode],
  );
  const chords = useMemo(() => diatonicChords(tonic, mode), [tonic, mode]);
  const analysis = useMemo(
    () => (measureNotes.length > 0 ? analyzeMeasure(measureNotes, tonic, mode) : null),
    [measureNotes, tonic, mode],
  );
  const measureChord = analysis?.chordIndex != null ? chords[analysis.chordIndex] : undefined;
  const shapes = useMemo(() => {
    if (!measureChord) return [];
    const quality = /(m|°|\+)7?$/.exec(measureChord.name)?.[1] ?? "";
    return chordShapes(tuning.strings, measureChord.tones[0] ?? 0, quality, capo);
  }, [measureChord, tuning, capo]);
  const difficulty = useMemo(() => measureDifficulty(measureNotes), [measureNotes]);
  const positioned = measureNotes.some((n) => n.string !== undefined && n.fret !== undefined);

  const positionText = current
    ? current.string !== undefined && current.fret !== undefined
      ? `${current.string}ª corda, casa ${current.fret}`
      : "fora da tablatura"
    : "";
  const outOfTab = current !== null && (current.string === undefined || current.fret === undefined);

  const showNote = (spot: FingeringSpot, title: string) => (
    <div className={css.altItem} key={`${spot.string}:${spot.fret}`} data-pending={sameSpot(pendingNote, spot) || undefined}>
      <button
        type="button"
        className={css.altPick}
        aria-pressed={sameSpot(pendingNote, spot)}
        aria-label={`${title}: ${spot.string}ª corda, casa ${spot.fret}`}
        onClick={() => onPendingNote(sameSpot(pendingNote, spot) ? null : spot)}
      >
        <ChordDiagram
          name={`${spot.string}ª · casa ${spot.fret}`}
          frets={singleNoteFrets(spot)}
          caption={`${spot.string}ª · casa ${spot.fret}`}
        />
        {current && current.string === spot.string && current.fret === spot.fret && (
          <span className={css.altCurrent}>atual</span>
        )}
      </button>
      <div className={css.altActions}>
        <button
          type="button"
          className={`${css.altAction} ${css.altConfirm}`}
          aria-label={`efetivar ${spot.string}ª corda, casa ${spot.fret}`}
          title="Efetivar (Enter)"
          onClick={() => onChooseNote(spot)}
        >
          <CheckIcon />
        </button>
        <button
          type="button"
          className={`${css.altAction} ${css.altCancel}`}
          aria-label={`descartar ${spot.string}ª corda, casa ${spot.fret}`}
          title="Descartar (Esc)"
          onClick={() => onPendingNote(null)}
        >
          <CancelIcon />
        </button>
      </div>
    </div>
  );

  const showShape = (shape: ChordShape) => {
    const isPending = pendingShape?.name === shape.name && pendingShape.frets.join(",") === shape.frets.join(",");
    return (
      <div className={css.altItem} key={`${shape.name}:${shape.frets.join(",")}`} data-pending={isPending || undefined}>
        <button
          type="button"
          className={css.altPick}
          aria-pressed={isPending}
          aria-label={`${measureChord?.name ?? "acorde"}: forma de ${shape.name}`}
          onClick={() => onPendingShape(isPending ? null : shape)}
        >
          <ChordDiagram name={shape.name} frets={shape.frets} />
        </button>
        <div className={css.altActions}>
          <button
            type="button"
            className={`${css.altAction} ${css.altConfirm}`}
            aria-label={`efetivar forma de ${shape.name}`}
            title="Efetivar forma nesta seleção (Enter)"
            onClick={() => onApplyShape(shape)}
          >
            <CheckIcon />
          </button>
          <button
            type="button"
            className={`${css.altAction} ${css.altCancel}`}
            aria-label={`descartar forma de ${shape.name}`}
            title="Descartar (Esc)"
            onClick={() => onPendingShape(null)}
          >
            <CancelIcon />
          </button>
        </div>
      </div>
    );
  };

  return (
    <aside className={`${css.rightColumn} ${active ? "" : css.rightColumnDim}`} aria-label="Nota e compasso">
      <section className={css.card}>
        <h2 className={css.panelTitle}>Nota selecionada</h2>
        {current && info ? (
          <>
            <p><b>{info.name}</b> · {positionText}</p>
            {outOfTab && (
              <p className={css.warn} role="status">
                ⚠ Fora da tablatura: sem posição nesta afinação e capo; não soa no playback.
              </p>
            )}
            {!info.inScale && (
              <p className={css.warn} role="status">
                ⚠ Fora da escala: o tom usa {info.scaleUses ?? "outra nota"}.
              </p>
            )}
            <h3 className={css.panelSubtitle}>Alternativas de digitação</h3>
            {alternatives.length > 0 ? (
              <div className={css.altGrid}>
                {alternatives.map((spot) => showNote(spot, info.name))}
              </div>
            ) : (
              <p className={css.legend}>Sem posição válida na afinação e capo atuais.</p>
            )}
            {fileManual(current) && (
              <button type="button" className={css.linkButton} onClick={() => onChooseNote()}>
                voltar à sugestão
              </button>
            )}
          </>
        ) : (
          <p className={css.legend}>Selecione uma nota na partitura para ver nome, corda e casa.</p>
        )}
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>
          Acorde do compasso{measureNumber !== null ? ` ${measureNumber}` : ""}
        </h2>
        {measureChord ? (
          <>
            <p><b>{measureChord.name}</b> · grau {measureChord.numeral}</p>
            {shapes.length > 0 ? (
              <>
                <h3 className={css.panelSubtitle}>Alternativas de forma</h3>
                <div className={css.altGrid}>{shapes.map(showShape)}</div>
              </>
            ) : (
              <p className={css.legend}>Sem formas prontas para este acorde.</p>
            )}
          </>
        ) : (
          <p className={css.legend}>
            {measureIndex >= 0 ? "Sem acorde reconhecido neste compasso." : "Selecione um compasso ou uma nota."}
          </p>
        )}
      </section>

      <section className={css.card}>
        <h2 className={css.panelTitle}>Dificuldade</h2>
        {positioned ? (
          <>
            <p><b>{difficulty.level}</b> · span de {difficulty.span} casa{difficulty.span === 1 ? "" : "s"}</p>
            <p className={css.diffLine}>
              Salto de mão: {difficulty.jumps} casa{difficulty.jumps === 1 ? "" : "s"} ·
              {" "}trocas de corda: {difficulty.stringChanges}
            </p>
          </>
        ) : (
          <p className={css.legend}>
            {measureIndex >= 0 ? "Sem notas posicionadas no compasso." : "Selecione um compasso."}
          </p>
        )}
      </section>
    </aside>
  );
}

function fileManual(note: Note): boolean {
  return note.positionSource === "manual";
}
