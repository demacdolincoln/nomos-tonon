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
      part.notes.push({ pitch: key % 128, start, duration: Math.max(PPQ, tick() - start) });
    }
    at = end;
    if (part.notes.length > 0) parts.push(part);
  }
  if (parts.length === 0) throw new ImportError("no_notes", at);

  const tracks: Track[] = withDurations(parts, warnings).map((part, t) => ({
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
      annotations: [],
    },
    warnings,
  };
}

type Part = { name: string; notes: Raw[] };

/** Alguns exportadores desligam cada nota no instante em que ela liga. */
function withDurations(parts: Part[], warnings: ImportWarning[]): Part[] {
  const broken = (p: Part) => p.notes.filter((n) => n.duration <= 1).length > p.notes.length / 2;
  const valid = parts.filter((p) => !broken(p));
  if (valid.length === parts.length) return parts;
  if (valid.length > 0) {
    warnings.push({ code: "track_without_durations", tick: 0 });
    return valid;
  }
  warnings.push({ code: "durations_estimated", tick: 0 });
  return parts.map((p) => {
    const starts = [...new Set(p.notes.map((n) => n.start))].sort((a, b) => a - b);
    return { ...p, notes: p.notes.map((n) => ({ ...n, duration: (starts[starts.indexOf(n.start) + 1] ?? n.start + PPQ) - n.start })) };
  });
}

/** Entre notas que soam juntas sem serem um acorde, as graves vão para a voz 2. */
function voices(notes: Raw[], warnings: ImportWarning[]): (Raw & { voice: 1 | 2 })[] {
  const snap = (tick: number) => Math.round(tick / 60) * 60;
  const spans = [...notes].sort((a, b) => a.start - b.start || a.pitch - b.pitch)
    .map((note) => ({ note, start: snap(note.start), end: Math.max(snap(note.start) + 60, snap(note.start + note.duration)) }));
  const result = spans.map((a) => {
    let higher = 0;
    let lower = 0;
    for (const b of spans) {
      const chord = a.start === b.start && a.end === b.end;
      if (chord || b.start >= a.end || a.start >= b.end) continue;
      if (b.note.pitch > a.note.pitch) higher++;
      if (b.note.pitch < a.note.pitch) lower++;
    }
    return { ...a, voice: (higher > lower ? 2 : 1) as 1 | 2 };
  });
  const clash = result.find((a, i) => result.slice(i + 1).some((b) =>
    a.voice === b.voice && a.start < b.start && b.start < a.end));
  if (clash) warnings.push({ code: "extra_voices", tick: clash.note.start });
  return result.map(({ note, voice }) => ({ ...note, voice }));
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
