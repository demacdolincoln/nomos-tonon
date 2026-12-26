import type { Note, Tuning } from "../model/score";

export const MAX_FRET = 19;
type Spot = { string: number; fret: number };
type State = { spots: Spot[]; cost: number; hand: number | null; ringing: Record<number, number>; previous?: State };

function candidates(pitches: number[], tuning: Tuning, capo: number): Spot[][] {
  let result: Spot[][] = [[]];
  for (const pitch of pitches) {
    result = result.flatMap((spots) => tuning.strings.flatMap((open, i) => {
      const spot = { string: 6 - i, fret: pitch - open - capo };
      if (spot.fret < 0 || spot.fret > MAX_FRET - capo || spots.some((s) => s.string === spot.string)) return [];
      const next = [...spots, spot];
      const pressed = next.map((s) => s.fret).filter((f) => f > 0);
      return pressed.length && Math.max(...pressed) - Math.min(...pressed) > 4 ? [] : [next];
    })).slice(0, 200);
  }
  return result;
}

function cost(spots: Spot[]) {
  const pressed = spots.map((s) => s.fret).filter((f) => f > 0);
  const span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
  return spots.reduce((sum, s) => sum + 0.15 * s.fret + 0.3 * Math.max(0, s.fret - 7), span);
}

export function suggestFingering(notes: Note[], tuning: Tuning, capo: number): Note[] {
  const groups = new Map<number, Note[]>();
  for (const note of [...notes].sort((a, b) => a.start - b.start || a.pitch - b.pitch)) {
    groups.set(note.start, [...(groups.get(note.start) ?? []), note]);
  }
  const playable: Note[][] = [];
  let states: State[] = [{ spots: [], cost: 0, hand: null, ringing: {} }];
  for (const group of groups.values()) {
    // posições escolhidas à mão são fixas
    const options = candidates(group.map((n) => n.pitch), tuning, capo).filter((spots) => group.every((n, i) =>
      n.positionSource !== "manual" || (spots[i]?.string === n.string && spots[i]?.fret === n.fret)));
    if (options.length === 0) continue;
    playable.push(group);
    states = options.map((spots) => {
      const pressed = spots.map((s) => s.fret).filter((f) => f > 0);
      const hand = pressed.length ? Math.min(...pressed) : null;
      let best: State | undefined;
      for (const previous of states) {
        const shift = hand === null || previous.hand === null ? 0 : Math.abs(hand - previous.hand);
        // reutilizar uma corda que ainda soa interrompe a nota
        const start = group[0]!.start;
        const cut = spots.filter((s) => (previous.ringing[s.string] ?? 0) > start + 60).length;
        const total = previous.cost + shift + cost(spots) + 2 * cut;
        if (!best || total < best.cost) {
          const ringing = { ...previous.ringing };
          spots.forEach((s, n) => { ringing[s.string] = group[n]!.start + group[n]!.duration; });
          best = { spots, cost: total, hand: hand ?? previous.hand, ringing, previous };
        }
      }
      return best!;
    });
  }
  const chosen = new Map<string, Spot>();
  let state: State | undefined = states.reduce((a, b) => (b.cost < a.cost ? b : a));
  for (let i = playable.length - 1; i >= 0 && state; i--, state = state.previous) {
    playable[i]?.forEach((note, n) => chosen.set(note.id, state!.spots[n]!));
  }
  return notes.map((original) => {
    if (original.positionSource === "manual") return original;
    const note = { ...original };
    delete note.string;
    delete note.fret;
    delete note.positionSource;
    const spot = chosen.get(note.id);
    return spot ? { ...note, ...spot, positionSource: "suggested" as const } : note;
  });
}

/** Deslocamento de oitava (-12, 0, +12) com menos notas fora do violão. */
export function bestShift(pitches: number[]): -12 | 0 | 12 {
  const outside = (shift: number) => pitches.filter((p) => p + shift < 40 || p + shift > 64 + MAX_FRET).length;
  return ([0, -12, 12] as const).reduce<-12 | 0 | 12>((best, s) => (outside(s) < outside(best) ? s : best), 0);
}
