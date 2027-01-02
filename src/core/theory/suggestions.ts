/**
 * Funções de análise e sugestão do modo Composição (ADR-011, item 3.7).
 *
 * Tudo é sugestão: nada aqui altera `Score` nem a armadura declarada.
 * Unidades: altura MIDI, classe de altura 0–11 (C = 0), duração em ticks.
 */
import type { Note } from "../model/score";
import { borrowedChords, functions } from "./harmony";
import { buildScale, diatonicChords, noteName, type Mode } from "./theory";

type TimedPitch = Pick<Note, "pitch" | "duration">;
type PositionedNote = Pick<Note, "pitch" | "duration" | "start">;

export interface MeasureSpan {
  start: number;
  duration: number;
}

const normalizePc = (pitch: number): number => ((pitch % 12) + 12) % 12;

const toneKey = (tones: readonly number[]): string =>
  [...new Set(tones.map(normalizePc))].sort((a, b) => a - b).join(",");

// ---------------------------------------------------------------------------
// Detecção de tom (Krumhansl-Schmuckler)
// ---------------------------------------------------------------------------

export interface DetectedKey {
  tonic: number;
  mode: "ionian" | "aeolian";
  score: number;
}

const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function pearson(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i] ?? 0;
    sumB += b[i] ?? 0;
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let numerator = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = (a[i] ?? 0) - meanA;
    const db = (b[i] ?? 0) - meanB;
    numerator += da * db;
    denA += da * da;
    denB += db * db;
  }
  if (denA <= 1e-12 || denB <= 1e-12) return 0;
  return numerator / Math.sqrt(denA * denB);
}

function normalizeLimit(limit: number): number {
  if (!Number.isFinite(limit)) return 0;
  return Math.max(0, Math.floor(limit));
}

/**
 * Lista ordenada das 24 tonalidades (maior/menor) detectadas; nunca altera o Score.
 * `limit` é o número máximo de resultados (padrão 24): valores ≤ 0, fracionários
 * (arredondados para baixo) ou não finitos limitam a lista ao piso não negativo
 * (0 ou inválido → lista vazia).
 */
export function detectKeys(notes: readonly TimedPitch[], limit = 24): DetectedKey[] {
  const histogram = new Array<number>(12).fill(0);
  let total = 0;
  for (const note of notes) {
    if (note.duration <= 0) continue;
    const pc = normalizePc(note.pitch);
    histogram[pc] = (histogram[pc] ?? 0) + note.duration;
    total += note.duration;
  }
  if (total === 0) return [];

  const candidates: DetectedKey[] = [];
  for (let tonic = 0; tonic < 12; tonic++) {
    const rotated = Array.from({ length: 12 }, (_, i) => histogram[(tonic + i) % 12] ?? 0);
    for (const mode of ["ionian", "aeolian"] as const) {
      const profile = mode === "ionian" ? MAJOR_PROFILE : MINOR_PROFILE;
      candidates.push({ tonic, mode, score: pearson(rotated, profile) });
    }
  }

  return candidates
    .map((key, index) => ({ key, index }))
    .sort((a, b) => {
      if (b.key.score !== a.key.score) return b.key.score - a.key.score;
      if (a.key.tonic !== b.key.tonic) return a.key.tonic - b.key.tonic;
      return a.index - b.index; // geração: jônio antes de eólio
    })
    .slice(0, normalizeLimit(limit))
    .map(({ key }) => key);
}

// ---------------------------------------------------------------------------
// Acordes por compasso
// ---------------------------------------------------------------------------

export type ChordFamily = "diatonic" | "seventh" | "borrowed";

export interface ChordSuggestion {
  name: string;
  tones: number[];
  numeral: string;
  family: ChordFamily;
  score: number;
  coverage: number;
  reason: string;
}

interface RawChord {
  name: string;
  tones: number[];
  numeral: string;
  family: ChordFamily;
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"] as const;

function seventhSuffix(third: number, fifth: number, seventh: number): string {
  // Qualidades diatônicas dos sete modos (casos cobertos pelos testes).
  if (third === 4 && fifth === 7 && seventh === 11) return "maj7";
  if (third === 4 && fifth === 7 && seventh === 10) return "7";
  if (third === 3 && fifth === 6 && seventh === 10) return "m7♭5";
  if (third === 3 && fifth === 7 && seventh === 10) return "m7";
  if (third === 3 && fifth === 6 && seventh === 9) return "°7";
  // Fora dos modos diatônicos: notação sistemática por intervalos (sem fallback ambíguo).
  const fifthLabel = fifth === 6 ? "♭5" : fifth === 8 ? "♯5" : fifth === 7 ? "" : `(${fifth})`;
  if (third === 3 && seventh === 11) return `mMaj7${fifthLabel}`;
  const thirdLabel = third === 3 ? "m" : third === 4 ? "" : `(${third})`;
  const seventhLabel =
    seventh === 11 ? "maj7" : seventh === 10 ? "7" : seventh === 9 ? "♭♭7" : `(${seventh})`;
  return `${thirdLabel}${seventhLabel}${fifthLabel}`;
}

function diatonicSevenths(tonic: number, mode: Mode): RawChord[] {
  const scale = buildScale(tonic, mode);
  return ROMAN.map((roman, i) => {
    const root = scale[i] ?? 0;
    const third = scale[(i + 2) % 7] ?? 0;
    const fifth = scale[(i + 4) % 7] ?? 0;
    const seventh = scale[(i + 6) % 7] ?? 0;
    const ti = (third - root + 12) % 12;
    const fi = (fifth - root + 12) % 12;
    const si = (seventh - root + 12) % 12;
    const numeral =
      (ti === 3 ? roman.toLowerCase() : roman) +
      (fi === 6 ? "°" : fi === 8 ? "+" : "") +
      "7";
    return {
      name: noteName(root, tonic, mode) + seventhSuffix(ti, fi, si),
      tones: [root, third, fifth, seventh],
      numeral,
      family: "seventh",
    };
  });
}

function chordCandidates(tonic: number, mode: Mode): RawChord[] {
  const all: RawChord[] = [
    ...diatonicChords(tonic, mode).map((chord) => ({ ...chord, family: "diatonic" as const })),
    ...diatonicSevenths(tonic, mode),
    ...borrowedChords(tonic, mode).map((chord) => ({ ...chord, family: "borrowed" as const })),
  ];
  const seen = new Set<string>();
  return all.filter((chord) => {
    const key = toneKey(chord.tones);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function measureWeights(
  notes: readonly PositionedNote[],
  measure: MeasureSpan,
): { histogram: number[]; total: number } {
  const histogram = new Array<number>(12).fill(0);
  let total = 0;
  const measureEnd = measure.start + measure.duration;
  for (const note of notes) {
    const start = Math.max(note.start, measure.start);
    const end = Math.min(note.start + note.duration, measureEnd);
    const weight = end - start;
    if (weight <= 0) continue;
    const pc = normalizePc(note.pitch);
    histogram[pc] = (histogram[pc] ?? 0) + weight;
    total += weight;
  }
  return { histogram, total };
}

const FAMILY_LABELS: Record<ChordFamily, string> = {
  diatonic: "diatônico",
  seventh: "tétrade diatônica",
  borrowed: "empréstimo modal",
};

/**
 * Melhores acordes para o trecho do compasso, com pontuação e razão.
 * `limit` (padrão 3) segue a mesma regra de `detectKeys`: ≤ 0, fracionário
 * (arredondado para baixo) ou não finito resultam no piso não negativo.
 */
export function chordSuggestions(
  notes: readonly PositionedNote[],
  measure: MeasureSpan,
  tonic: number,
  mode: Mode,
  limit = 3,
): ChordSuggestion[] {
  const { histogram, total } = measureWeights(notes, measure);
  if (total === 0) return [];

  return chordCandidates(tonic, mode)
    .map((candidate, index) => {
      const inside = candidate.tones.reduce((sum, pc) => sum + (histogram[normalizePc(pc)] ?? 0), 0);
      const coverage = inside / total;
      const score = coverage - 0.5 * (1 - coverage);
      return { candidate, index, coverage, score };
    })
    .filter(({ coverage }) => coverage > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    })
    .slice(0, normalizeLimit(limit))
    .map(({ candidate, coverage, score }) => ({
      name: candidate.name,
      tones: [...candidate.tones],
      numeral: candidate.numeral,
      family: candidate.family,
      score,
      coverage,
      reason: `${FAMILY_LABELS[candidate.family]} · cobre ${Math.round(coverage * 100)}%`,
    }));
}

// ---------------------------------------------------------------------------
// Próximos acordes
// ---------------------------------------------------------------------------

export type ChordFunction = "T" | "S" | "D" | null;

export interface NextChord {
  name: string;
  tones: number[];
  reason: string;
  score: number;
  function: ChordFunction;
}

export interface CurrentChordLike {
  tones: readonly number[];
}

const NEXT_TABLE: readonly (readonly [number, string])[][] = [
  [[4, "dominante"], [5, "relativo"], [3, "subdominante"]],
  [[4, "dominante"], [0, "resolução"], [6, "relativo"]],
  [[5, "relativo"], [3, "subdominante"], [0, "resolução"]],
  [[0, "resolução"], [4, "dominante"], [1, "relativo"]],
  [[0, "resolução"], [5, "relativo"], [3, "subdominante"]],
  [[3, "subdominante"], [1, "relativo"], [0, "resolução"]],
  [[0, "resolução"], [2, "relativo"], [4, "dominante"]],
];

const NEXT_SCORES = [1, 0.7, 0.5] as const;

function resolveDegree(tonic: number, mode: Mode, current: number | CurrentChordLike): number | null {
  const chords = diatonicChords(tonic, mode);
  if (typeof current === "number") {
    return Number.isInteger(current) && current >= 0 && current < chords.length ? current : null;
  }
  const tones = current.tones.map(normalizePc);
  const rootPc = tones[0] ?? 0;
  const scale = buildScale(tonic, mode);
  const rootDegree = scale.indexOf(rootPc);
  if (rootDegree >= 0) return rootDegree;

  const toneSet = new Set(tones);
  let bestDegree = 0;
  let bestOverlap = -1;
  chords.forEach((chord, index) => {
    const overlap = chord.tones.filter((pc) => toneSet.has(pc)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestDegree = index;
    }
  });
  return bestDegree;
}

/**
 * Próximos acordes a partir do grau atual ou de um acorde, com pontuação, razão e função.
 * Grau numérico válido é inteiro em [0, 6]; qualquer outro valor (inclusive não
 * inteiro ou não finito) devolve lista vazia. Um acorde resolve o grau pela raiz
 * na escala ou pela tríade diatônica de maior interseção de tons.
 */
export function nextChordSuggestions(
  tonic: number,
  mode: Mode,
  current: number | CurrentChordLike,
): NextChord[] {
  const degree = resolveDegree(tonic, mode, current);
  if (degree === null) return [];
  const chords = diatonicChords(tonic, mode);
  const funcs = functions(mode);
  const currentTones = typeof current === "number" ? chords[degree]?.tones : current.tones;
  const seen = new Set<string>(currentTones ? [toneKey(currentTones)] : []);

  const entries: { chord: NextChord; order: number }[] = [];
  let order = 0;

  const row = NEXT_TABLE[degree];
  if (!row) return [];
  row.forEach(([target, reason], position) => {
    const chord = chords[target];
    if (!chord) return;
    const key = toneKey(chord.tones);
    if (seen.has(key)) return;
    seen.add(key);
    const fn = funcs?.[target] ?? null;
    entries.push({
      chord: {
        name: chord.name,
        tones: [...chord.tones],
        reason,
        score: NEXT_SCORES[position] ?? 0.3,
        function: fn === "T" || fn === "S" || fn === "D" ? fn : null,
      },
      order: order++,
    });
  });

  for (const borrowed of borrowedChords(tonic, mode)) {
    const key = toneKey(borrowed.tones);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      chord: {
        name: borrowed.name,
        tones: [...borrowed.tones],
        reason: "empréstimo modal",
        score: 0.3,
        function: null,
      },
      order: order++,
    });
  }

  return entries
    .sort((a, b) => {
      if (b.chord.score !== a.chord.score) return b.chord.score - a.chord.score;
      return a.order - b.order;
    })
    .map(({ chord }) => chord);
}
