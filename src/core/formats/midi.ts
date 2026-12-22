import { PPQ, type Measure, type Note, type Score, type Track } from "../model/score";
import { ImportError, type ImportWarning } from "./importError";

type Raw = Omit<Note, "id" | "voice">;
export type ImportResult =
  | { ok: true; score: Score; warnings: ImportWarning[] }
  | { ok: false; error: ImportError };

export function importMidi(data: Uint8Array): ImportResult {
  try {
    return { ok: true, ...read(data) };
  } catch (error) {
    if (error instanceof ImportError) return { ok: false, error };
    throw error;
  }
}

function read(data: Uint8Array): { score: Score; warnings: ImportWarning[] } {
  let at = 0;
  const byte = () => {
    const value = data[at++];
    if (value === undefined) throw new ImportError("truncated", at - 1);
    return value;
  };
  const number = (size: number) => Array.from({ length: size }).reduce<number>((v) => v * 256 + byte(), 0);
  const variable = () => {
    let value = 0;
    let part = 128;
    while (part & 128) value = value * 128 + ((part = byte()) & 127);
    return value;
  };
  const id = () => String.fromCharCode(...data.slice(at, (at += 4)));

  if (id() !== "MThd") throw new ImportError("not_midi", 0);
  const headerEnd = number(4) + 8;
  const format = number(2);
  const count = number(2);
  const division = number(2);
  if (format > 1) throw new ImportError("unsupported_format", 8);
  if (division === 0 || division & 0x8000) throw new ImportError("unsupported_timing", 12);
  at = headerEnd;

  const warnings: ImportWarning[] = [];
  const tempos: Score["tempos"] = [];
  const signatures: { tick: number; value: [number, number] }[] = [];
  let keyHint: Score["keyHint"];
  const parts: { name: string; notes: Raw[] }[] = [];
  let percussion = false;

  for (let t = 0; t < count; ) {
    const chunk = id();
    const length = number(4);
    const end = at + length;
    if (end > data.length) throw new ImportError("truncated", data.length);
    if (chunk !== "MTrk") { at = end; continue; }
    t++;
    const part = { name: `Faixa ${t}`, notes: [] as Raw[] };
    const open = new Map<number, number[]>(); // canal e altura -> inícios
    let time = 0;
    let status = 0;
    const tick = () => Math.round((time * PPQ) / division);
    const close = (pitch: number, start: number) =>
      part.notes.push({ pitch, start, duration: Math.max(1, tick() - start) });

    while (at < end) {
      time += variable();
      if ((data[at] ?? 0) & 128) status = byte();
      if (status === 0xff) {
        const type = byte();
        const size = variable();
        const body = data.slice(at, (at += size));
        const [a = 0, b = 0, c = 0] = body;
        if (type === 3) part.name = new TextDecoder().decode(body) || part.name;
        if (type === 0x51) tempos.push({ tick: tick(), bpm: Math.round(60_000_000 / (a * 65536 + b * 256 + c)) });
        if (type === 0x58) signatures.push({ tick: tick(), value: [a || 4, 2 ** b] });
        if (type === 0x59) keyHint ??= { fifths: a > 127 ? a - 256 : a, minor: b === 1 };
      } else if (status === 0xf0 || status === 0xf7) {
        const size = variable();
        at += size;
      } else {
        const kind = status >> 4;
        const first = byte();
        const second = kind === 0xc || kind === 0xd ? 0 : byte();
        if (kind !== 8 && kind !== 9) continue;
        if ((status & 15) === 9) {
          if (!percussion) warnings.push({ code: "percussion_ignored", tick: tick() });
          percussion = true;
          continue;
        }
        const key = (status & 15) * 128 + first;
        if (kind === 9 && second > 0) open.set(key, [...(open.get(key) ?? []), tick()]);
        else {
          const start = open.get(key)?.shift();
          if (start !== undefined) close(first, start);
        }
      }
    }
    for (const [key, starts] of open) for (const start of starts) {
      warnings.push({ code: "note_without_end", tick: start });
      close(key % 128, start);
    }
    at = end;
    if (part.notes.length > 0) parts.push(part);
  }
  if (parts.length === 0) throw new ImportError("no_notes", at);

  const tracks: Track[] = parts.map((part, t) => ({
    name: part.name,
    tuning: { name: "Padrão", strings: [40, 45, 50, 55, 59, 64] },
    capo: 0,
    notes: voices(part.notes, warnings).map((n, i) => ({ id: `${t}-${i}`, ...n })),
  }));
  const last = tracks.flatMap((t) => t.notes).reduce((max, n) => Math.max(max, n.start + n.duration), 0);
  tempos.sort((a, b) => a.tick - b.tick);
  const distinct = tempos.filter((t, i) => t.bpm !== tempos[i - 1]?.bpm);
  return {
    score: {
      measures: measures(signatures.sort((a, b) => a.tick - b.tick), last),
      tempos: distinct.length ? distinct : [{ tick: 0, bpm: 120 }],
      ...(keyHint && { keyHint }),
      tracks,
      sections: [],
    },
    warnings,
  };
}

/** Voz 1, salvo sobreposição; notas com mesmo início e duração formam acorde. */
function voices(notes: Raw[], warnings: ImportWarning[]): (Raw & { voice: 1 | 2 })[] {
  const active: (Raw | undefined)[] = [];
  let warned = false;
  return [...notes].sort((a, b) => a.start - b.start || a.pitch - b.pitch).map((note) => {
    const free = (v: number) => {
      const other = active[v];
      return !other || other.start + other.duration <= note.start ||
        (other.start === note.start && other.duration === note.duration);
    };
    const index = free(0) ? 0 : 1;
    if (index === 1 && !free(1) && !warned) {
      warnings.push({ code: "extra_voices", tick: note.start });
      warned = true;
    }
    active[index] = note;
    return { ...note, voice: index === 0 ? 1 : 2 };
  });
}

/** Mudanças de fórmula no meio de um compasso valem a partir do seguinte. */
function measures(signatures: { tick: number; value: [number, number] }[], last: number): Measure[] {
  const result: Measure[] = [];
  for (let start = 0; start < last; ) {
    const timeSignature = signatures.filter((s) => s.tick <= start).at(-1)?.value ?? [4, 4];
    const duration = (timeSignature[0] * 4 * PPQ) / timeSignature[1];
    result.push({ start, duration, timeSignature });
    start += duration;
  }
  return result;
}
