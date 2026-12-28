/**
 * Auxiliares de análise para a coluna esquerda da Composição (item 7.11).
 *
 * Sugestões são sempre sugestão: não alteram o `Score` nem a armadura declarada.
 * A detecção completa de tom (Krumhansl-Schmuckler, item 10.2) ainda está
 * pendente; aqui partimos do tom atual/declarado e oferecemos relativo e vizinhos.
 */
import type { Note } from "../model/score";
import { borrowedChords } from "./harmony";
import { buildScale, diatonicChords, MODES, type Mode } from "./theory";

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

export interface MeasureNoteSummary {
  pc: number;
  count: number;
  voices: number[];
  inScale: boolean;
}

export interface MeasureAnalysis {
  chordIndex: number | null;
  notes: MeasureNoteSummary[];
}

/** Resumo das notas de um compasso e melhor tríade diatônica por cobertura. */
export function analyzeMeasure(notes: readonly Note[], tonic: number, mode: Mode): MeasureAnalysis {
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

  if (notes.length === 0) return { chordIndex: null, notes: summaries };

  const chords = diatonicChords(tonic, mode);
  let best = 0;
  let bestScore = -Infinity;
  chords.forEach((chord, index) => {
    let score = 0;
    for (const n of notes) {
      const pc = ((n.pitch % 12) + 12) % 12;
      score += chord.tones.includes(pc) ? 1 : -0.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return { chordIndex: best, notes: summaries };
}

export interface NextChord {
  name: string;
  tones: number[];
  reason: string;
}

const NEXT: [number, string][][] = [
  [[4, "dominante"], [5, "relativo"], [3, "subdominante"]],
  [[4, "dominante"], [0, "resolução"], [6, "relativo"]],
  [[5, "relativo"], [3, "subdominante"], [0, "resolução"]],
  [[0, "resolução"], [4, "dominante"], [1, "relativo"]],
  [[0, "resolução"], [5, "relativo"], [3, "subdominante"]],
  [[3, "subdominante"], [1, "relativo"], [0, "resolução"]],
  [[0, "resolução"], [2, "relativo"], [4, "dominante"]],
];

/** Candidatos de próximo acorde a partir de um grau do campo, com razão. */
export function nextChordSuggestions(
  tonic: number,
  mode: Mode,
  currentIndex: number,
): NextChord[] {
  const chords = diatonicChords(tonic, mode);
  const degrees = NEXT[currentIndex] ?? NEXT[0]!;
  const result: NextChord[] = [];
  const seen = new Set<string>();
  for (const [index, reason] of degrees) {
    const chord = chords[index];
    if (!chord || seen.has(chord.name)) continue;
    seen.add(chord.name);
    result.push({ name: chord.name, tones: chord.tones, reason });
  }
  const borrowed = borrowedChords(tonic, mode)[0];
  if (borrowed && !seen.has(borrowed.name)) {
    result.push({ name: borrowed.name, tones: borrowed.tones, reason: "empréstimo modal" });
  }
  return result;
}
