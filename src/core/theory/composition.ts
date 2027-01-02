/**
 * Auxiliares de análise para a coluna esquerda da Composição (item 7.11).
 *
 * Sugestões são sempre sugestão: não alteram o `Score` nem a armadura declarada.
 * Detecção de tom, acordes por compasso e próximos acordes seguem a ADR-011
 * (`suggestions.ts`); aqui ficam tom atual/relativo/vizinhos, resumo de notas,
 * nota fora da escala e dificuldade.
 */
import type { Note } from "../model/score";
import { chordSuggestions, detectKeys, type ChordSuggestion, type MeasureSpan } from "./suggestions";
import { buildScale, diatonicChords, noteName, MODES, type Mode } from "./theory";

export { nextChordSuggestions } from "./suggestions";
export type { ChordFamily, ChordSuggestion, NextChord } from "./suggestions";

export interface KeyChoice {
  tonic: number;
  mode: Mode;
  reason: string;
}

const MODE_ORDER = Object.keys(MODES) as Mode[];

/** Tom atual seguido do relativo e dos vizinhos (dominante e subdominante). */
export function keySuggestions(tonic: number, mode: Mode): KeyChoice[] {
  const degree = MODE_ORDER.indexOf(mode);
  const parent = (tonic - (MODES.ionian[degree] ?? 0) + 12) % 12;
  let relative: KeyChoice;
  if (mode === "ionian") {
    relative = { tonic: (tonic + 9) % 12, mode: "aeolian", reason: "relativo menor" };
  } else if (mode === "aeolian") {
    relative = { tonic: (tonic + 3) % 12, mode: "ionian", reason: "relativo maior" };
  } else {
    relative = { tonic: parent, mode: "ionian", reason: "relativo maior" };
  }
  const all: KeyChoice[] = [
    { tonic, mode, reason: "tom atual" },
    relative,
    { tonic: (tonic + 7) % 12, mode, reason: "vizinho (dominante)" },
    { tonic: (tonic + 5) % 12, mode, reason: "vizinho (subdominante)" },
  ];
  const seen = new Set<string>();
  return all.filter((k) => {
    const id = `${k.tonic}-${k.mode}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/**
 * Sugestões de tom da Composição (ADR-011 / item 10.2): com notas, o tom
 * detectado (jônio/eólio) vem primeiro, seguido do relativo e dos vizinhos
 * dele; sem notas (ou duração zero), mantém o tom atual e seus vizinhos.
 * Nunca altera o `Score` nem o `keyHint` declarado.
 */
export function detectedKeySuggestions(
  notes: readonly Pick<Note, "pitch" | "duration">[],
  tonic: number,
  mode: Mode,
): KeyChoice[] {
  const detected = detectKeys(notes, 1)[0];
  if (!detected) return keySuggestions(tonic, mode);
  const [, ...related] = keySuggestions(detected.tonic, detected.mode);
  return [{ tonic: detected.tonic, mode: detected.mode, reason: "tom detectado" }, ...related];
}

export interface MeasureNoteSummary {
  pc: number;
  count: number;
  voices: number[];
  inScale: boolean;
}

export interface MeasureAnalysis {
  chordIndex: number | null;
  notes: MeasureNoteSummary[];
  /** Melhores acordes do compasso, em ordem, com pontuação e razão (ADR-011). */
  suggestions: ChordSuggestion[];
}

/** Resumo das notas de um compasso e melhor acorde diatônico por cobertura ponderada. */
export function analyzeMeasure(
  notes: readonly Note[],
  tonic: number,
  mode: Mode,
  measure?: MeasureSpan,
): MeasureAnalysis {
  const scale = buildScale(tonic, mode);
  const counts = new Map<number, { count: number; voices: Set<number> }>();
  for (const n of notes) {
    const pc = ((n.pitch % 12) + 12) % 12;
    const entry = counts.get(pc) ?? { count: 0, voices: new Set<number>() };
    entry.count += 1;
    entry.voices.add(n.voice);
    counts.set(pc, entry);
  }
  const summaries: MeasureNoteSummary[] = [...counts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([pc, entry]) => ({
      pc,
      count: entry.count,
      voices: [...entry.voices].sort((a, b) => a - b),
      inScale: scale.includes(pc),
    }));

  if (notes.length === 0) return { chordIndex: null, notes: summaries, suggestions: [] };

  const span: MeasureSpan = measure ?? {
    start: Math.min(...notes.map((n) => n.start)),
    duration:
      Math.max(...notes.map((n) => n.start + n.duration)) - Math.min(...notes.map((n) => n.start)),
  };
  const suggestions = chordSuggestions(notes, span, tonic, mode, 3);
  const best = suggestions[0];
  if (!best || best.family === "borrowed") {
    return { chordIndex: null, notes: summaries, suggestions };
  }
  const chords = diatonicChords(tonic, mode);
  const rootPc = best.tones[0] ?? 0;
  const index = chords.findIndex((chord) => chord.tones[0] === rootPc);
  return { chordIndex: index >= 0 ? index : null, notes: summaries, suggestions };
}

export interface NoteScaleInfo {
  /** Nome da nota com oitava, ex.: "F 4". */
  name: string;
  inScale: boolean;
  /** Quando fora da escala, a nota do tom com a mesma letra (ou vizinha cromática). */
  scaleUses?: string;
}

/** Nome da nota com oitava e, se fora da escala do tom, qual nota o tom usa. */
export function noteScaleInfo(pitch: number, tonic: number, mode: Mode): NoteScaleInfo {
  const pc = ((pitch % 12) + 12) % 12;
  const name = noteName(pc, tonic, mode);
  const octave = Math.floor(pitch / 12) - 1;
  const label = `${name} ${octave}`;
  const scale = buildScale(tonic, mode);
  if (scale.includes(pc)) return { name: label, inScale: true };
  const scaleNames = scale.map((p) => noteName(p, tonic, mode));
  const sameLetter = scaleNames.find((n) => n[0] === name[0]);
  const neighbor = [(pc + 1) % 12, (pc + 11) % 12].find((p) => scale.includes(p));
  const scaleUses = sameLetter ?? (neighbor !== undefined ? noteName(neighbor, tonic, mode) : undefined);
  return scaleUses === undefined
    ? { name: label, inScale: false }
    : { name: label, inScale: false, scaleUses };
}

export interface MeasureDifficulty {
  /** Maior extensão da mão (diferença entre a maior e a menor casa pressionada) entre ataques. */
  span: number;
  /** Soma dos deslocamentos de mão entre ataques consecutivos (em casas). */
  jumps: number;
  /** Trocas do conjunto de cordas entre ataques consecutivos. */
  stringChanges: number;
  level: "Baixa" | "Média" | "Alta";
}

/** Dificuldade resumida de um compasso a partir das posições já sugeridas/manuais. */
export function measureDifficulty(notes: readonly Note[]): MeasureDifficulty {
  const groups = new Map<number, Note[]>();
  for (const n of notes) {
    if (n.string === undefined || n.fret === undefined) continue;
    const group = groups.get(n.start) ?? [];
    group.push(n);
    groups.set(n.start, group);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => a - b).map(([, g]) => g);
  let span = 0;
  let jumps = 0;
  let stringChanges = 0;
  let previousHand: number | null = null;
  let previousStrings = "";
  for (const group of ordered) {
    const pressed = group.map((n) => n.fret!).filter((f) => f > 0);
    if (pressed.length > 0) span = Math.max(span, Math.max(...pressed) - Math.min(...pressed));
    const hand = pressed.length > 0 ? Math.min(...pressed) : null;
    if (hand !== null) {
      if (previousHand !== null) jumps += Math.abs(hand - previousHand);
      previousHand = hand;
    }
    const strings = [...new Set(group.map((n) => n.string!))].sort((a, b) => a - b).join(",");
    if (previousStrings && strings !== previousStrings) stringChanges += 1;
    previousStrings = strings;
  }
  const score = span * 1.5 + jumps * 0.5 + stringChanges * 0.5;
  const level = score <= 4.5 ? "Baixa" : score <= 7 ? "Média" : "Alta";
  return { span, jumps, stringChanges, level };
}
