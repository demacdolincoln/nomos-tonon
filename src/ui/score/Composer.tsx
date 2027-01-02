import { useEffect, useMemo, useRef, useState } from "react";
import { arrange } from "../../core/model/arrange";
import { addNote, editNote, notesInMeasures, removeNote, shiftPitch, type NoteEdit } from "../../core/model/edits";
import { bestShift, suggestFingering } from "../../core/fingering/suggest";
import { chordShapeEdits, type ChordShape, type FingeringSpot } from "../../core/fingering/alternatives";
import { retuneEdits } from "../../core/fingering/retune";
import { importMidi, type ImportResult } from "../../core/formats/midi";
import { ScoreView, type FretEntry, type ScoreActions } from "./ScoreView";
import { exportMusicXml } from "../../core/formats/musicxml";
import { sanitizeLineBreaks, toggleLineBreak as toggleBreak } from "../../services/render/lineBreaks";
import { locateNote } from "../../services/render/locate";
import type { EntryPoint, NoteClick } from "../../services/render/scoreRenderer";
import { entryStartTick } from "../../services/render/entry";
import { measuresOf, singleMeasure, toggleSelection, type SelectionItem } from "../../services/render/selection";
import type { PlaybackVoice } from "../../services/render/playback";
import { OptionGroup } from "../shared/OptionGroup";
import { SHORTCUTS } from "../shared/shortcuts";
import { Switch } from "../shared/Switch";
import {
  bpmForPlaybackSpeed, MAX_PLAYBACK_BPM, MIN_PLAYBACK_BPM, playbackSpeedForBpm,
} from "../../services/render/playback";
import type { Note, SectionLabel, Tuning } from "../../core/model/score";
import { validateScore, type Violation } from "../../core/model/validate";
import { adaptPosition, positionPitch } from "../../core/fingering/edits";
import { MAX_FRET } from "../../core/fingering/suggest";
import { keyFromHint, keyHintFromKey, scaleFromKeyHint } from "../../core/theory/harmony";
import type { Mode } from "../../core/theory/theory";
import { defaultTuning, tuningToStrings } from "../../core/tuning";
import { updatePreferences } from "../../state/preferencesStore";
import { canRedo, canUndo, pushHistory, redoHistory, replacePresent, startHistory, syncHistory, undoHistory, type History } from "../../state/history";
import { TuningPanel } from "../shared/TuningPanel";
import { ComposerLeftColumn } from "./ComposerLeftColumn";
import { ComposerRightColumn } from "./ComposerRightColumn";
import { ComposerFretboard } from "./ComposerFretboard";
import css from "../app.module.css";

const OCTAVES = { "uma abaixo": -12, original: 0, "uma acima": 12 };
const FIGURES = { semibreve: 1920, "mínima": 960, "semínima": 480, colcheia: 240, semicolcheia: 120 } as const;
type Figure = keyof typeof FIGURES;
const FIGURE_NAMES = Object.keys(FIGURES) as Figure[];
const figureFor = (duration: number): Figure | null => FIGURE_NAMES.find((name) => FIGURES[name] === duration) ?? null;
type Spot = FingeringSpot;
const SPEED_PRESETS = { "50%": 0.5, "75%": 0.75, "100%": 1 } as const;
type SpeedPreset = keyof typeof SPEED_PRESETS;
type EditorMode = "select" | "edit";
const MODES = ["seleção", "edição"] as const;
const WARNINGS: Record<string, string> = {
  track_without_durations: "Uma faixa do arquivo não tinha durações e foi ignorada.",
  durations_estimated: "O arquivo não traz durações: foram estimadas pela nota seguinte.",
  extra_voices: "Há trechos com mais de duas vozes: algumas durações foram encurtadas.",
  percussion_ignored: "A percussão foi ignorada.",
  note_without_end: "Há notas sem fim no arquivo.",
};
function keyChoiceFromHint(hint: { fifths: number; minor: boolean; mode?: Mode } | undefined): { tonic: number; mode: Mode } {
  return hint ? keyFromHint(hint) : { tonic: 0, mode: "ionian" };
}

export interface Loaded {
  added?: Note[];
  removed?: string[];
  track?: number;
  name: string; result: ImportResult;
  octave: keyof typeof OCTAVES; tuning: Tuning; capo: number; edits: Record<string, Spot>;
  /** Quebras de linha deste projeto (só visualização, nunca exportadas; ADR-010). */
  lineBreaksAfter?: number[];
}

interface Saving { enabled: boolean; toggle: (on: boolean) => void; error: boolean }
interface Props {
  file: Loaded | null;
  onLoad: (f: Loaded) => void;
  saving: Saving;
  onNewBlank?: () => void;
  initialTuning?: Tuning;
  initialCapo?: number;
}

export function Composer({ file, onLoad, saving, onNewBlank, initialTuning, initialCapo }: Props) {
  const octave = file?.octave ?? "original";
  const tuning = file?.tuning ?? initialTuning ?? defaultTuning();
  const capo = file?.capo ?? initialCapo ?? 0;
  const initialHint = file?.result.ok ? file.result.score.keyHint : undefined;
  const [keyChoice, setKeyChoice] = useState(() => keyChoiceFromHint(initialHint));
  const lastHint = useRef(initialHint);
  const [note, setNote] = useState<string | null>(null);
  const [pendingNote, setPendingNote] = useState<FingeringSpot | null>(null);
  const [pendingShape, setPendingShape] = useState<ChordShape | null>(null);
  const [tuningOpen, setTuningOpen] = useState(false);
  /** Aviso de posições manuais recalculadas; vale só enquanto `file` for o arquivo que o gerou. */
  const [notice, setNotice] = useState<{ text: string; file: Loaded } | null>(null);
  // Mudar afinação, capo ou oitava preserva as alturas: a posição manual é mantida (com a casa
  // ajustada na mesma corda, se preciso); a que não cabe deixa de ser restrição e volta à
  // sugestão pelo contexto, com aviso (desfazer restaura).
  const change = (patch: Partial<Loaded>) => {
    if (!file) return;
    let newEdits: Record<string, Spot> = { ...file.edits, ...patch.edits };
    let released = 0;
    if ((patch.tuning !== undefined || patch.capo !== undefined || patch.octave !== undefined) && file.result.ok) {
      const result = retuneEdits(
        {
          tracks: file.result.score.tracks.map((t) => t.notes),
          track: patch.track ?? file.track ?? 0,
          added: patch.added ?? file.added ?? [],
          removed: patch.removed ?? file.removed ?? [],
          octaveShift: OCTAVES[patch.octave ?? file.octave],
        },
        file.edits,
        patch.tuning ?? file.tuning,
        patch.capo ?? file.capo,
      );
      newEdits = { ...result.edits, ...patch.edits };
      released = result.incompatible.length;
    }
    const next: Loaded = { ...file, edits: newEdits, ...patch };
    commit(next);
    setNotice(released > 0
      ? { text: `${released} ${released === 1 ? "posição manual não cabe" : "posições manuais não cabem"} na nova afinação, capo ou oitava e ${released === 1 ? "voltou" : "voltaram"} à sugestão (se não houver posição possível, fica fora da tablatura). Desfazer (Ctrl+Z) restaura.`, file: next }
      : null);
  };
  /** Ação explícita sobre a tablatura: limpa as posições manuais e deixa a sugestão recalcular tudo. */
  const resetSuggestions = () => {
    if (!file || Object.keys(file.edits).length === 0) return;
    const next: Loaded = { ...file, edits: {} };
    commit(next);
    setNotice({ text: "Posições manuais limpas: o algoritmo voltou a sugerir todas as posições. Desfazer (Ctrl+Z) restaura.", file: next });
  };
  /** Aplica afinação/capo do painel e persiste nas preferências. */
  const applyTuning = (nextTuning: Tuning, nextCapo: number) => {
    change({ tuning: nextTuning, capo: nextCapo });
    void updatePreferences({
      tuningName: nextTuning.name,
      tuningStrings: tuningToStrings(nextTuning),
      capo: nextCapo,
    });
  };
  const [selection, setSelection] = useState<SelectionItem[]>([]);
  const selected = useMemo(() => measuresOf(selection), [selection]);
  /** Rótulo de seção em edição (tecla R ou botão da faixa): trecho e texto digitado. */
  const [labelEditing, setLabelEditing] = useState<{ startMeasure: number; endMeasure: number; text: string } | null>(null);
  const [speed, setSpeed] = useState(1);
  const [voice, setVoice] = useState<PlaybackVoice>("both");
  const [mode, setMode] = useState<EditorMode>("select");
  const [entryVoice, setEntryVoice] = useState<1 | 2>(1);
  const [entryDuration, setEntryDuration] = useState(480);
  const [playing, setPlaying] = useState(false);
  /** Histórico de estados para desfazer/refazer (item 7.9). */
  const [history, setHistory] = useState<History<Loaded> | null>(null);
  // Arquivo de fora (novo, importado, aberto) reinicia o histórico; o que veio de uma edição, não.
  const syncedHistory = syncHistory(history, file);
  if (syncedHistory !== history) setHistory(syncedHistory);
  const scoreRef = useRef<ScoreActions>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);
  const score = file?.result.ok ? file.result.score : null;
  const baseBpm = score?.tempos[0]?.bpm ?? 90;
  const playbackBpm = bpmForPlaybackSpeed(baseBpm, speed);
  const activeSpeedPreset = (Object.entries(SPEED_PRESETS) as [SpeedPreset, number][])
    .find(([, ratio]) => Math.abs(ratio - speed) < 1e-9)?.[0] ?? null;
  const measureCount = score?.measures.length ?? 0;
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const lineBreaksAfter = useMemo(
    () => sanitizeLineBreaks(file?.lineBreaksAfter ?? [], measureCount),
    [file?.lineBreaksAfter, measureCount],
  );
  const selectedMeasure = singleMeasure(selection);
  const hasLineBreak = selectedMeasure !== null && lineBreaksAfter.includes(selectedMeasure);
  const scalePcs = useMemo(() => {
    if (!score?.keyHint) return undefined;
    return scaleFromKeyHint(score.keyHint.fifths, score.keyHint.minor, score.keyHint.mode);
  }, [score?.keyHint]);
  useEffect(() => {
    const hint = score?.keyHint;
    if (hint === lastHint.current) return;
    lastHint.current = hint;
    setKeyChoice(keyChoiceFromHint(hint));
  }, [score?.keyHint]);

  const notes = useMemo(() => suggestFingering(
    arrange((score?.tracks[file?.track ?? 0]?.notes ?? []).map((n) => ({ ...n, pitch: n.pitch + OCTAVES[octave] })),
      file?.added ?? [], file?.removed ?? []).map((n) => {
      const edit = file?.edits[n.id];
      return edit ? { ...n, ...edit, positionSource: "manual" as const } : n;
    }),
    tuning, capo), [score, octave, tuning, capo, file?.edits, file?.track, file?.added, file?.removed]);
  const current = notes.find((n) => n.id === note);
  const taken = notes.filter((n) => current && n.id !== current.id && n.start === current.start).map((n) => n.string);
  const alternatives = current ? tuning.strings.map((open, i) => ({ string: 6 - i, fret: current.pitch - open - capo }))
    .filter((a) => a.fret >= 0 && a.fret <= MAX_FRET - capo && !taken.includes(a.string)).reverse() : [];
  const measureIndex = useMemo(() => {
    if (current) {
      const idx = score?.measures.findIndex((m) => current.start >= m.start && current.start < m.start + m.duration) ?? -1;
      if (idx >= 0) return idx;
    }
    if (selected.length > 0) return [...selected].sort((a, b) => a - b)[0]!;
    return -1;
  }, [current, selected, score]);
  const measureNotes = useMemo(() => {
    const measure = measureIndex >= 0 ? score?.measures[measureIndex] : undefined;
    if (!measure) return [];
    return notes.filter((n) => n.start >= measure.start && n.start < measure.start + measure.duration);
  }, [measureIndex, score, notes]);
  /** Notas que a faixa do braço mostra: compassos selecionados; sem seleção, o compasso da nota escolhida. */
  const fretboardNotes = useMemo(() => {
    if (!score || notes.length === 0) return [];
    const measureStarts = selected.length > 0
      ? selected.map((index) => score.measures[index]).filter((m) => m !== undefined)
      : measureIndex >= 0 ? [score.measures[measureIndex]].filter((m) => m !== undefined) : [];
    if (measureStarts.length === 0) return [];
    return notes.filter((n) => measureStarts.some((m) => n.start >= m.start && n.start < m.start + m.duration));
  }, [score, notes, selected, measureIndex]);
  const choose = (spot?: Spot) => {
    if (!file || !current) return;
    setPendingNote(null);
    setPendingShape(null);
    const edits = { ...file.edits };
    if (spot) edits[current.id] = spot;
    else delete edits[current.id];
    commit({ ...file, edits });
  };
  /** Aplica uma forma de acorde às notas do compasso selecionado (desfazível). */
  const applyShape = (shape: ChordShape) => {
    if (!file || measureIndex < 0) return;
    const edits = chordShapeEdits(measureNotes, shape.frets, tuning, capo);
    setPendingShape(null);
    if (Object.keys(edits).length === 0) return;
    commit({ ...file, edits: { ...file.edits, ...edits } });
  };
  const missing = notes.filter((n) => n.fret === undefined).length;

  /** Grava um novo estado no histórico e aplica. */
  const commit = (next: Loaded) => {
    setHistory((prev) => pushHistory(prev ?? startHistory(file as Loaded), next));
    onLoad(next);
  };

  /** Troca o tom/modo sugerido da coluna esquerda e atualiza a armadura declarada (desfazível). */
  const changeKey = (nextTonic: number, nextMode: Mode) => {
    if (!file || !file.result.ok) return;
    const hint = keyHintFromKey(nextTonic, nextMode);
    lastHint.current = hint;
    setKeyChoice({ tonic: nextTonic, mode: nextMode });
    commit({
      ...file,
      result: {
        ok: true,
        score: { ...file.result.score, keyHint: hint },
        warnings: file.result.warnings,
      },
    });
  };

  // quebras de linha ficam fora do histórico (ADR-010): desfazer mantém as atuais
  const keepBreaks = (state: Loaded): Loaded => ({ ...state, lineBreaksAfter: file?.lineBreaksAfter });

  const undo = () => {
    if (!history || !canUndo(history)) return;
    const next = undoHistory(history, keepBreaks);
    setHistory(next);
    onLoad(next.present);
  };

  const redo = () => {
    if (!history || !canRedo(history)) return;
    const next = redoHistory(history, keepBreaks);
    setHistory(next);
    onLoad(next.present);
  };

  /** Edição recusada: o texto vale só enquanto `file` for o arquivo em que a recusa aconteceu. */
  const [editError, setEditError] = useState<{ text: string; file: Loaded } | null>(null);

  /**
   * Aplica uma transformação nas notas da trilha ativa. A edição só vale se a partitura continua
   * válida: `transform` devolve o mesmo array quando recusa, e o que ela introduziria de violação
   * dos invariantes (docs/domain-model.md) é recusado, com o texto `refusal` ou a violação.
   * `adjustEdits` ajusta as posições manuais no mesmo passo do histórico.
   */
  const applyNotes = (
    transform: (notes: Note[]) => Note[],
    refusal: string,
    adjustEdits?: (edits: Loaded["edits"], after: Note[]) => Loaded["edits"],
  ): string | null => {
    if (!file || !file.result.ok) return null;
    const trackIdx = file.track ?? 0;
    const score = file.result.score;
    const before = score.tracks[trackIdx]?.notes ?? [];
    const after = transform(before);
    if (after === before) { setEditError({ text: refusal, file }); return null; }
    const newScore = {
      ...score,
      tracks: score.tracks.map((t, i) => (i === trackIdx ? { ...t, notes: after } : t)),
    };
    // uma partitura importada pode já trazer violações: só recusa o que a edição introduz
    const violationKey = (v: Violation) => `${v.code}|${v.noteId ?? ""}`;
    const known = new Set(validateScore(score).map(violationKey));
    const introduced = validateScore(newScore).find((v) => !known.has(violationKey(v)));
    if (introduced) { setEditError({ text: `Edição recusada: ${introduced.message}`, file }); return null; }
    commit({
      ...file,
      edits: adjustEdits ? adjustEdits(file.edits, after) : file.edits,
      result: { ok: true, score: newScore, warnings: file.result.warnings },
    });
    return after.find((n) => !before.some((b) => b.id === n.id))?.id ?? null;
  };

  /** Adiciona uma nota e seleciona a nota criada; com `spot`, grava a posição manual. */
  const addEntryNote = (edit: NoteEdit, spot?: Spot, select = true) => {
    if (!file || !file.result.ok) return;
    const beforeIds = new Set((file.result.score.tracks[file.track ?? 0]?.notes ?? []).map((n) => n.id));
    const addedId = applyNotes(
      (notes) => addNote(notes, edit),
      "Já existe uma nota igual nesse ponto.",
      spot ? (edits, after) => {
        const added = after.find((n) => !beforeIds.has(n.id));
        return added ? { ...edits, [added.id]: spot } : edits;
      } : undefined,
    );
    if (addedId && select) setNote(addedId);
  };

  /** Adiciona uma nota (dó central, figura e voz escolhidas) no início do compasso. */
  const addNoteToMeasure = (measureIndex: number) => {
    if (!file || !file.result.ok) return;
    const measure = file.result.score.measures[measureIndex];
    if (!measure) return;
    addEntryNote({
      start: entryStartTick(measure, 0, entryDuration),
      duration: entryDuration,
      pitch: 60,
      voice: entryVoice,
    }, undefined, false);
  };

  /** Troca entre seleção (compassos, ações globais) e edição (nota individual e entrada). */
  const changeMode = (next: EditorMode) => {
    setMode(next);
    if (next === "select") {
      setNote(null);
      setPendingNote(null);
      setPendingShape(null);
    } else {
      setSelection([]);
    }
  };

  /** Entrada pela pauta: altura vem do y clicado e o início do compasso vem do x. */
  const addFromStaff = (point: EntryPoint) => {
    if (mode !== "edit") return;
    if (!file || !file.result.ok || point.staff !== 0 || point.pitch === undefined) return;
    const measure = file.result.score.measures[point.measure];
    if (!measure) return;
    addEntryNote({
      start: entryStartTick(measure, point.ratio, entryDuration),
      duration: entryDuration,
      pitch: point.pitch,
      voice: entryVoice,
    });
  };

  /** Entrada pela tablatura: a casa digitada sobre a corda define a posição manual e a altura. */
  const addFromFret = (entry: FretEntry) => {
    if (mode !== "edit") return;
    if (!file || !file.result.ok) return;
    const measure = file.result.score.measures[entry.measure];
    if (!measure) return;
    const maxFret = Math.max(0, MAX_FRET - file.capo);
    if (!Number.isInteger(entry.fret) || entry.fret < 0 || entry.fret > maxFret) {
      setEditError({ text: `Casa inválida: use um número inteiro de 0 a ${maxFret}.`, file });
      return;
    }
    const pitch = positionPitch({ string: entry.string, fret: entry.fret }, file.tuning, file.capo);
    if (pitch === undefined) {
      setEditError({ text: "Corda ou casa inválida para a afinação atual.", file });
      return;
    }
    addEntryNote({
      start: entryStartTick(measure, entry.ratio, entryDuration),
      duration: entryDuration,
      pitch,
      voice: entryVoice,
    }, { string: entry.string, fret: entry.fret });
  };

  /** Remove a nota atualmente escolhida para edição, com a posição manual dela. */
  const removeCurrentNote = () => {
    if (!note || !file) return;
    applyNotes((notes) => removeNote(notes, note), "Não há nota para apagar.", (edits) => {
      const rest = { ...edits };
      delete rest[note];
      return rest;
    });
    setNote(null);
  };

  /**
   * Transpõe as notas indicadas por semitons. A posição manual de cada uma acompanha a nota
   * na mesma corda, se a casa couber no braço; senão a nota volta a ser sugerida pelo custo.
   */
  const transposeIds = (ids: readonly string[], semitones: number) => {
    if (!file || ids.length === 0) return;
    const idSet = new Set(ids);
    applyNotes(
      (notes) => {
        const moved = shiftPitch(notes, ids, semitones);
        if (moved === notes) return notes;
        return moved.map((n) => {
          if (!idSet.has(n.id) || (n.string === undefined && n.fret === undefined)) return n;
          const adapted = n.string !== undefined && n.fret !== undefined
            ? adaptPosition({ string: n.string, fret: n.fret }, n.pitch + OCTAVES[file.octave], file.tuning, file.capo)
            : null;
          const copy = { ...n };
          if (adapted) {
            copy.string = adapted.string;
            copy.fret = adapted.fret;
            copy.positionSource = "manual";
          } else {
            delete copy.string;
            delete copy.fret;
            delete copy.positionSource;
          }
          return copy;
        });
      },
      ids.length === 1
        ? "A nota sairia da faixa de alturas MIDI (0 a 127)."
        : "As notas sairiam da faixa de alturas MIDI (0 a 127).",
      (edits, after) => {
        const next = { ...edits };
        for (const id of ids) {
          const spot = edits[id];
          const moved = after.find((n) => n.id === id);
          if (!spot || !moved) continue;
          const adapted = adaptPosition(spot, moved.pitch + OCTAVES[file.octave], file.tuning, file.capo);
          if (adapted) next[id] = adapted;
          else delete next[id];
        }
        return next;
      },
    );
  };
  const transposeCurrent = (semitones: number) => {
    if (!note) return;
    transposeIds([note], semitones);
  };
  /** Ação global do modo de seleção: transpõe todas as notas dos compassos selecionados. */
  const transposeSelection = (semitones: number) => {
    if (!file || !file.result.ok || selected.length === 0) return;
    const score = file.result.score;
    const trackNotes = score.tracks[file.track ?? 0]?.notes ?? [];
    const measures = selected
      .map((index) => score.measures[index])
      .filter((m): m is NonNullable<typeof m> => m !== undefined);
    transposeIds(notesInMeasures(trackNotes, measures), semitones);
  };
  const shiftCurrentOctave = (semitones: number) => transposeCurrent(semitones);
  const shiftCurrentPitch = (semitones: number) => transposeCurrent(semitones);

  /** Muda a duração da nota atualmente escolhida. */
  const setCurrentDuration = (duration: number) => {
    if (!note) return;
    applyNotes((notes) => editNote(notes, note, { duration }), "Não foi possível alterar a duração dessa nota.");
  };

  const selectionLabel = () => selected.length ? `Seleção: compassos ${[...selected].sort((a, b) => a - b).map((i) => i + 1).join(", ")}. ` : "";

  /** Liga ou desliga a quebra de linha após o compasso (por projeto, fora do histórico, nunca exportada). */
  const toggleLineBreak = (measure: number) => {
    if (!file) return;
    const next: Loaded = { ...file, lineBreaksAfter: toggleBreak(lineBreaksAfter, measure, measureCount) };
    setHistory((prev) => (prev ? replacePresent(prev, next) : prev));
    onLoad(next);
  };

  /** Abre a edição do rótulo para o trecho selecionado (ou para o rótulo que contém um só compasso). */
  const openLabelEditor = (measures: readonly number[]) => {
    if (!score || measures.length === 0) return;
    const unique = [...new Set(measures)]
      .filter((m) => Number.isInteger(m) && m >= 0 && m < measureCount)
      .sort((a, b) => a - b);
    if (unique.length === 0) return;
    const start = unique[0]!;
    const end = unique[unique.length - 1]!;
    const existing = score.sections.find((s) => s.startMeasure === start && s.endMeasure === end)
      ?? (start === end ? score.sections.find((s) => s.startMeasure <= start && start <= s.endMeasure) : undefined)
      ?? score.sections.find((s) => s.startMeasure === start);
    setLabelEditing(existing
      ? { startMeasure: existing.startMeasure, endMeasure: existing.endMeasure, text: existing.text }
      : { startMeasure: start, endMeasure: end, text: "" });
  };

  /** Edita (ou cria) o rótulo de seção de um trecho. Texto vazio remove o rótulo. */
  const setSectionLabel = (startMeasure: number, endMeasure: number, text: string) => {
    if (!file || !file.result.ok) return;
    const trimmed = text.trim();
    const newSections = score!.sections.filter((s) => s.startMeasure !== startMeasure);
    if (trimmed) {
      newSections.push({ startMeasure, endMeasure, text: trimmed });
      newSections.sort((a, b) => a.startMeasure - b.startMeasure);
    }
    const next: Loaded = {
      ...file,
      result: { ok: true, score: { ...score!, sections: newSections }, warnings: file.result.warnings },
    };
    commit(next);
    setLabelEditing(null);
  };

  /** Clique num rótulo: seleciona seus compassos; com Shift, inclui os rótulos de mesmo nome. */
  const selectSection = (section: SectionLabel, additive: boolean) => {
    if (!score) return;
    const ranges = additive
      ? [section, ...score.sections.filter((s) => s.text === section.text)]
      : [section];
    const picked = new Set<number>();
    for (const s of ranges) {
      const start = Math.max(0, Math.min(measureCount - 1, s.startMeasure));
      const end = Math.max(start, Math.min(measureCount - 1, s.endMeasure));
      for (let m = start; m <= end; m++) picked.add(m);
    }
    setSelection([...picked].sort((a, b) => a - b).map((measure) => ({ kind: "measure" as const, measure, staff: 0 })));
  };

  const toggle = () => { scoreRef.current?.playPause(); };
  /** Troca a voz ativa de reprodução; 1/2 também passa a ser a voz das próximas notas. */
  const chooseVoice = (next: PlaybackVoice) => {
    setVoice(next);
    if (next === "1" || next === "2") setEntryVoice(next === "2" ? 2 : 1);
  };
  const pickNote = (hit: NoteClick) => {
    if (!score) return;
    setNote(locateNote(notes, score.measures, hit));
  };
  const selectMeasure = (measure: number, staff: number, additive: boolean) => {
    setSelection((list) => {
      const item: SelectionItem = { kind: "measure", measure, staff };
      if (additive) return toggleSelection(list, item);
      const only = list.length === 1 && list[0]?.kind === "measure" && list[0].measure === measure && list[0].staff === staff;
      return only ? [] : [item];
    });
  };
  const selectElement = (item: SelectionItem) => setSelection((list) => toggleSelection(list, item));

  const xml = useMemo(() => {
    if (!score?.tracks[file?.track ?? 0] || !file) return null;
    return exportMusicXml({ ...score, tracks: [{ ...score.tracks[file.track ?? 0]!, tuning, capo, notes }] },
      file.name.replace(/\.midi?$/i, ""));
  }, [score, file, tuning, capo, notes]);
  const download = () => {
    if (!xml) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" }));
    link.download = `${file?.name.replace(/\.midi?$/i, "")}.musicxml`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const addedCount = (file?.added?.length ?? 0) + (file?.removed?.length ?? 0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Não tratar atalhos globais quando o foco está num campo de texto
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;

      if (e.code === "Escape") {
        if (pendingNote || pendingShape) {
          e.preventDefault();
          setPendingNote(null);
          setPendingShape(null);
          return;
        }
        setSelection([]);
        setNote(null);
        return;
      }
      if (e.code === "Enter" && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (pendingNote) {
          e.preventDefault();
          choose(pendingNote);
          return;
        }
        if (pendingShape) {
          e.preventDefault();
          applyShape(pendingShape);
          return;
        }
      }
      if (e.ctrlKey && e.code === "KeyZ") {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.code === "Delete" || e.code === "Backspace")) {
        e.preventDefault();
        removeCurrentNote();
        return;
      }
      if (e.ctrlKey && e.code === SHORTCUTS.lineBreak.code) {
        e.preventDefault();
        const m = singleMeasure(selection);
        if (m !== null) toggleLineBreak(m);
        return;
      }
      if (!e.ctrlKey && !e.shiftKey && !e.altKey && e.code === "KeyR") {
        e.preventDefault();
        if (labelEditing) return;
        openLabelEditor(measuresOf(selection));
        return;
      }
      if (e.ctrlKey && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
        e.preventDefault();
        const semitones = e.code === "ArrowUp" ? 12 : -12;
        // modo de seleção: ação global sobre os compassos selecionados
        if (mode === "select" && selected.length > 0) transposeSelection(semitones);
        else if (note) shiftCurrentOctave(semitones);
        else if (selected.length > 0) transposeSelection(semitones);
        return;
      }
      if (current && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
        e.preventDefault();
        const step = e.code === "ArrowUp" ? -1 : 1;
        const next = alternatives[alternatives.findIndex((a) => a.string === current.string) + step];
        if (next) choose(next);
      }
      if (!e.ctrlKey && !e.shiftKey && !e.altKey &&
        (e.code === SHORTCUTS.voice1.code || e.code === SHORTCUTS.voice2.code)) {
        e.preventDefault();
        chooseVoice(e.code === SHORTCUTS.voice1.code ? "1" : "2");
        return;
      }
      if (e.code !== SHORTCUTS.play.code || (e.target as HTMLElement).closest("input, select, button, label")) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Foca o input ao abrir a edição do rótulo.
  useEffect(() => {
    if (!labelEditing) return;
    labelInputRef.current?.focus();
  }, [labelEditing]);

  useEffect(() => {
    setPendingNote(null);
    setPendingShape(null);
  }, [note, file, tuning, capo]);

  return (
    <div className={score ? css.composerLayout : undefined}>
      {score && (
        <ComposerLeftColumn
          score={score}
          notes={notes}
          tuning={tuning}
          capo={capo}
          onOpenTuning={() => setTuningOpen(true)}
          tonic={keyChoice.tonic}
          mode={keyChoice.mode}
          onKeyChange={changeKey}
          selectedMeasures={selectedSet}
        />
      )}
      <section className={css.card}>
      <div className={css.save}>
        <Switch label="salvar no navegador" checked={saving.enabled} onChange={saving.toggle} />
        {saving.error && <span role="alert" className={css.warn}>Não foi possível usar o armazenamento.</span>}
      </div>
      <label>abrir MIDI <input type="file" accept=".mid,.midi,audio/midi" onChange={async (e) => {
        const chosen = e.target.files?.[0];
        if (!chosen) return;
        setSelection([]);
        setNote(null);
        const result = importMidi(new Uint8Array(await chosen.arrayBuffer()));
        const shift = result.ok ? bestShift(result.score.tracks[0]!.notes.map((n) => n.pitch)) : 0;
        const octave = shift === 0 ? "original" : shift < 0 ? "uma abaixo" : "uma acima";
        onLoad({ name: chosen.name, result, octave, tuning: defaultTuning(), capo: 0, edits: {} });
      }} /></label>
      {!file && <button type="button" className={css.end} onClick={() => onNewBlank?.()}>Nova composição em branco</button>}
      <p className={css.legend}>O arquivo é lido no navegador e não é enviado. <a href={`${import.meta.env.BASE_URL}esboco.html`}>Ver o esboço do editor</a>.</p>
      {file && !file.result.ok && <p role="alert">Não foi possível abrir: {file.result.error.code}.</p>}
      {score && (
        <>
          <p>{file?.name} · {score.measures.length} compassos · {score.tempos[0]?.bpm} BPM
          </p>
          {file?.result.ok && file.result.warnings.map((w, i) => <p key={i} className={css.warn}>⚠ {WARNINGS[w.code]}</p>)}
          <div className={css.bar}>
            <button type="button" onClick={undo} disabled={!history || !canUndo(history)} aria-label="desfazer">↶</button>
            <button type="button" onClick={redo} disabled={!history || !canRedo(history)} aria-label="refazer">↷</button>
            <label className={css.bpmControl}>
              andamento:
              <input type="range" min={MIN_PLAYBACK_BPM} max={MAX_PLAYBACK_BPM} step={1}
                value={playbackBpm} aria-label="andamento da reprodução em BPM"
                title="Ajuste o andamento durante a reprodução"
                onChange={(e) => setSpeed(playbackSpeedForBpm(baseBpm, Number(e.target.value)))} />
              <span className={css.bpmValue}>{playbackBpm} BPM</span>
            </label>
            <OptionGroup label="velocidade" options={Object.keys(SPEED_PRESETS) as SpeedPreset[]}
              value={activeSpeedPreset} onChange={(v) => setSpeed(SPEED_PRESETS[v])} />
            {score.tracks.length > 1 && <OptionGroup label="faixa" options={score.tracks.map((_, i) => String(i + 1))}
              value={String((file?.track ?? 0) + 1)} onChange={(v) => change({ track: Number(v) - 1, added: [], removed: [] })} />}
            <OptionGroup label="oitava" options={Object.keys(OCTAVES) as (keyof typeof OCTAVES)[]} value={octave} onChange={(v) => change({ octave: v })} />
            <button type="button" onClick={() => setTuningOpen(true)} aria-label="abrir painel de afinação e capo">
              Afinação: {tuning.name} · capo {capo}
            </button>
            {Object.keys(file?.edits ?? {}).length > 0 && (
              <button type="button" onClick={resetSuggestions} title="Limpar posições manuais e sugerir tudo de novo (desfazível)">
                Voltar às sugestões
              </button>
            )}
            <button type="button" className={css.end} onClick={download}>⤓ exportar MusicXML</button>
          </div>
          <TuningPanel
            open={tuningOpen}
            onClose={() => setTuningOpen(false)}
            onApply={applyTuning}
            tuning={tuning}
            capo={capo}
          />
          {notice && notice.file === file && <p role="status" className={css.warn}>⚠ {notice.text}</p>}
          {missing > 0 && (
            <p role="alert" className={css.warn}>
              ⚠ {missing} {missing === 1 ? "nota fora da tablatura" : "notas fora da tablatura"} (anel e cor na pauta; {missing === 1 ? "não soa" : "não soam"} no playback).
            </p>
          )}
          {editError && editError.file === file && <p role="alert" className={css.warn}>⚠ {editError.text}</p>}
          {file && selected.length === 1 && !note && (
            <button type="button" onClick={() => addNoteToMeasure(selected[0]!)} aria-label="adicionar nota no compasso">+ nota</button>
          )}
          {file && (
            <div className={css.bar} role="group" aria-label="modo de edição da partitura">
              <OptionGroup label="modo" options={MODES} value={mode === "edit" ? "edição" : "seleção"}
                onChange={(v) => changeMode(v === "edição" ? "edit" : "select")} />
              {mode === "edit" && (<>
                <OptionGroup label="voz da nota" options={["1", "2"] as const} value={entryVoice === 2 ? "2" : "1"}
                  onChange={(v) => setEntryVoice(v === "2" ? 2 : 1)} />
                <OptionGroup label="figura da entrada" options={FIGURE_NAMES} value={figureFor(entryDuration)}
                  onChange={(v) => setEntryDuration(FIGURES[v])} />
                <span className={css.legend}>Clique na pauta ou digite a casa sobre a corda na tablatura; Enter confirma, Esc cancela. Clique numa nota para editá-la individualmente.</span>
              </>)}
            </div>
          )}
          {mode === "select" && (
            <div className={css.group} role="group" aria-label="ações da seleção">
              <span>{selectionLabel()}</span>
              <button type="button" aria-label="descer oitava dos compassos selecionados" disabled={selected.length === 0} onClick={() => transposeSelection(-12)}>oitava ↓</button>
              <button type="button" aria-label="subir oitava dos compassos selecionados" disabled={selected.length === 0} onClick={() => transposeSelection(12)}>oitava ↑</button>
              <button type="button" className={css.iconButton}
                aria-label="quebra de linha após o compasso selecionado"
                title="Quebra de linha após o compasso selecionado (Ctrl+Enter)"
                aria-pressed={hasLineBreak}
                disabled={selectedMeasure === null}
                onClick={() => { if (selectedMeasure !== null) toggleLineBreak(selectedMeasure); }}>
                <svg viewBox="0 0 12 12" width={14} height={14} aria-hidden="true">
                  <path d="M10 1v5H3M5.5 3.5 3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button type="button" className={css.iconButton}
                aria-label="editar rótulo dos compassos selecionados"
                title="Rótulo de seção (R)"
                disabled={selected.length === 0}
                onClick={() => openLabelEditor(selected)}>
                <svg viewBox="0 0 14 14" width={14} height={14} aria-hidden="true">
                  <path d="M1.5 2.5h7l3.5 4.5-3.5 4.5h-7z" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
                  <circle cx="3.8" cy="7" r="0.9" fill="currentColor" />
                </svg>
              </button>
            </div>
          )}
          <p className={css.legend}>
            {mode === "select"
              ? `${selectionLabel()}Modo de seleção: clique num compasso; Shift+clique alterna compassos na seleção; as ações valem para os compassos selecionados; Esc limpa.`
              : "Modo de edição: clique numa nota para editar altura, corda e figura; clique na pauta ou na linha de uma corda da tablatura para adicionar nota."}
          </p>
          {labelEditing && (
            <div className={css.group}>
              <label>{labelEditing.startMeasure === labelEditing.endMeasure
                ? `Rótulo (compasso ${labelEditing.startMeasure + 1}):`
                : `Rótulo (compassos ${labelEditing.startMeasure + 1} a ${labelEditing.endMeasure + 1}):`}</label>
              <input
                ref={labelInputRef}
                className={css.input}
                value={labelEditing.text}
                onChange={(e) => setLabelEditing({ ...labelEditing, text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.code === "Enter") {
                    e.preventDefault();
                    setSectionLabel(labelEditing.startMeasure, labelEditing.endMeasure, labelEditing.text);
                  }
                  if (e.code === "Escape") { e.preventDefault(); setLabelEditing(null); }
                }}
                aria-label={labelEditing.startMeasure === labelEditing.endMeasure
                  ? `Rótulo do compasso ${labelEditing.startMeasure + 1}`
                  : `Rótulo dos compassos ${labelEditing.startMeasure + 1} a ${labelEditing.endMeasure + 1}`}
              />
              <button type="button" onClick={() => setSectionLabel(labelEditing.startMeasure, labelEditing.endMeasure, labelEditing.text)}>OK</button>
              <button type="button" onClick={() => setLabelEditing(null)}>Cancelar</button>
            </div>
          )}
          {file && addedCount > 0 && <button type="button" onClick={() => commit({ ...file, added: [], removed: [] })}>desfazer todos os baixos</button>}
          <div className={css.picker}>
            {!current ? <span>Clique numa nota da pauta ou da tablatura para escolher a corda (↑ ↓ trocam).</span> : (<>
              <span>Nota selecionada:</span>
              {alternatives.map((a) => (
                <button key={a.string} type="button" aria-pressed={a.string === current.string} onClick={() => choose(a)}>
                  {a.string}ª · casa {a.fret}
                </button>
              ))}
              {file?.edits[current.id] && <button type="button" onClick={() => choose()}>voltar à sugestão</button>}
              <div className={css.end}>
                <button type="button" onClick={() => shiftCurrentPitch(-1)} aria-label="descer meio tom">altura ↓</button>
                <button type="button" onClick={() => shiftCurrentPitch(1)} aria-label="subir meio tom">altura ↑</button>
                <button type="button" onClick={() => shiftCurrentOctave(-12)} aria-label="descer oitava">oitava ↓</button>
                <button type="button" onClick={() => shiftCurrentOctave(12)} aria-label="subir oitava">oitava ↑</button>
                <OptionGroup label="figura da nota" options={FIGURE_NAMES} value={figureFor(current.duration)}
                  onChange={(v) => setCurrentDuration(FIGURES[v])} />
                <button type="button" onClick={removeCurrentNote} aria-label="apagar nota">apagar</button>
              </div>
            </>)}
          </div>
          <div className={css.mediaBar} role="group" aria-label="barra de mídia">
            <button type="button" className={css.mediaButton} onClick={() => scoreRef.current?.restart()}
              aria-label="voltar ao início" title="Voltar ao início">⏮</button>
            <button type="button" className={`${css.play} ${css.mediaButton}`} onClick={toggle}
              aria-label={playing ? "pausar" : "tocar"} title="Tocar ou pausar (Espaço)">{playing ? "■" : "▶"}</button>
            <span className={css.group} role="group" aria-label="voz">
              <span>voz:</span>
              {([["1", "1"], ["2", "2"], ["both", "ambas"]] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={voice === value}
                  aria-label={value === "both" ? "ambas as vozes" : `voz ${label}`}
                  onClick={() => chooseVoice(value)}>{label}</button>
              ))}
            </span>
          </div>
          {xml && <ScoreView ref={scoreRef} xml={xml} selection={selection} speed={speed} voice={voice} pickedNote={current?.id ?? null}
            onSelect={selectMeasure} onSelectSection={selectSection} onSelectElement={selectElement} onPickNote={pickNote}
            entryMode={mode === "edit"} onEntryPoint={addFromStaff} onFretEntry={addFromFret} onPlayingChange={setPlaying}
            lineBreaksAfter={lineBreaksAfter} measureCount={measureCount} sections={score?.sections ?? []} scalePcs={scalePcs} />}
        </>
      )}
      </section>
      {score && (
        <ComposerRightColumn
          tonic={keyChoice.tonic}
          mode={keyChoice.mode}
          tuning={tuning}
          capo={capo}
          current={current ?? null}
          selectedMeasures={selectedSet}
          alternatives={alternatives}
          measureIndex={measureIndex}
          measureNotes={measureNotes}
          pendingNote={pendingNote}
          onPendingNote={setPendingNote}
          onChooseNote={choose}
          pendingShape={pendingShape}
          onPendingShape={setPendingShape}
          onApplyShape={applyShape}
        />
      )}
      {score && <ComposerFretboard notes={fretboardNotes} tuning={tuning} />}
    </div>
  );
}
