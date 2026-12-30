import { positionPitch } from "../fingering/edits";
import { PPQ, type Note, type Score } from "./score";

/** Faixa de alturas MIDI válidas (docs/domain-model.md). */
export const MIN_PITCH = 0;
export const MAX_PITCH = 127;

export const isValidPitch = (pitch: number): boolean =>
  Number.isInteger(pitch) && pitch >= MIN_PITCH && pitch <= MAX_PITCH;

export interface Violation {
  code:
    | "no-tracks" | "measure-gap" | "measure-duration"
    | "pitch" | "duration" | "start" | "beyond-end" | "voice"
    | "duplicate-id" | "duplicate-note" | "position";
  message: string;
  noteId?: string;
}

/** Verifica os campos de uma nota que não dependem do resto da partitura. */
export function noteFieldProblems(note: Pick<Note, "start" | "duration" | "pitch">): Violation["code"][] {
  const problems: Violation["code"][] = [];
  if (!isValidPitch(note.pitch)) problems.push("pitch");
  if (!Number.isInteger(note.duration) || note.duration <= 0) problems.push("duration");
  if (!Number.isInteger(note.start) || note.start < 0) problems.push("start");
  return problems;
}

/** Duas notas são idênticas quando coincidem voz, ponto, altura, duração e posição. */
export const noteKey = (n: Note): string =>
  [n.voice, n.start, n.pitch, n.duration, n.string ?? "", n.fret ?? ""].join("|");

/**
 * Confere os invariantes de `docs/domain-model.md`. Devolve a lista de violações (vazia = válida),
 * sem lançar: quem edita decide se recusa a operação.
 */
export function validateScore(score: Score): Violation[] {
  const violations: Violation[] = [];
  if (score.tracks.length === 0) {
    violations.push({ code: "no-tracks", message: "A partitura precisa de ao menos uma trilha." });
  }

  let end = 0;
  score.measures.forEach((measure, index) => {
    const [beats, unit] = measure.timeSignature;
    if (measure.start !== end) {
      violations.push({ code: "measure-gap", message: `O compasso ${index + 1} não começa onde o anterior termina.` });
    }
    if (measure.duration !== (beats * 4 * PPQ) / unit) {
      violations.push({ code: "measure-duration", message: `A duração do compasso ${index + 1} não combina com a fórmula ${beats}/${unit}.` });
    }
    end = measure.start + measure.duration;
  });

  const ids = new Set<string>();
  for (const track of score.tracks) {
    const keys = new Set<string>();
    for (const note of track.notes) {
      const add = (code: Violation["code"], message: string) => violations.push({ code, message, noteId: note.id });
      if (ids.has(note.id)) add("duplicate-id", `O identificador ${note.id} se repete.`);
      ids.add(note.id);
      for (const problem of noteFieldProblems(note)) {
        if (problem === "pitch") add("pitch", `Altura ${note.pitch} fora da faixa MIDI (${MIN_PITCH} a ${MAX_PITCH}).`);
        if (problem === "duration") add("duration", "A duração da nota precisa ser um número inteiro positivo de ticks.");
        if (problem === "start") add("start", "O início da nota não pode ser negativo.");
      }
      if (note.start + note.duration > end) add("beyond-end", "A nota passa do fim da partitura.");
      if (note.voice !== 1 && note.voice !== 2) add("voice", "Só existem as vozes 1 e 2.");
      const key = noteKey(note);
      if (keys.has(key)) add("duplicate-note", "Já existe uma nota idêntica nesse ponto, voz e altura.");
      keys.add(key);
      if (note.string !== undefined || note.fret !== undefined) {
        const sounds = note.string === undefined || note.fret === undefined
          ? undefined
          : positionPitch({ string: note.string, fret: note.fret }, track.tuning, track.capo);
        if (sounds !== note.pitch) add("position", "A corda e a casa não combinam com a altura, a afinação e o capo.");
      }
    }
  }
  return violations;
}
