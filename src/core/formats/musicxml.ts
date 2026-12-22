import { PPQ, type Note, type Score, type Track } from "../model/score";

const GRID = 60; // fusa; quiálteras ainda não são tratadas
const VALUES: [number, string, boolean][] = [
  [1920, "whole", false], [1440, "half", true], [960, "half", false], [720, "quarter", true], [480, "quarter", false],
  [360, "eighth", true], [240, "eighth", false], [180, "16th", true], [120, "16th", false], [60, "32nd", false],
];
const SHARPS = "C C# D D# E F F# G G# A A# B".split(" ");
const FLATS = "C Db D Eb E F Gb G Ab A Bb B".split(" ");
// XML não aceita caracteres de controle, comuns em nomes de faixa de MIDI.
const escape = (text: string) => [...text].filter((c) => c >= " ").join("")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const snap = (tick: number) => Math.round(tick / GRID) * GRID;

function pitchXml(midi: number, flats: boolean) {
  const [step = "C", sign] = (flats ? FLATS : SHARPS)[midi % 12] ?? "C";
  const alter = sign ? `<alter>${sign === "#" ? 1 : -1}</alter>` : "";
  return `<pitch><step>${step}</step>${alter}<octave>${Math.floor(midi / 12) - 1}</octave></pitch>`;
}

interface Span { start: number; end: number; notes: Note[] }

/** Grupos de uma voz, ajustados à grade e sem sobreposição. */
function spans(notes: Note[]): Span[] {
  const byStart = new Map<number, Span>();
  for (const note of notes) {
    const start = snap(note.start);
    const end = Math.max(start + GRID, snap(note.start + note.duration));
    const span = byStart.get(start) ?? { start, end, notes: [] };
    span.end = Math.min(span.end, end);
    span.notes.push(note);
    byStart.set(start, span);
  }
  const list = [...byStart.values()].sort((a, b) => a.start - b.start);
  list.forEach((span, i) => { span.end = Math.min(span.end, list[i + 1]?.start ?? span.end); });
  return list;
}

/** Uma voz de um compasso, numa das pautas (1 = notação, 2 = tablatura). */
function voiceXml(list: Span[], from: number, to: number, voice: number, staff: 1 | 2, flats: boolean) {
  let out = "";
  const write = (begin: number, end: number, span?: Span) => {
    for (let at = begin; at < end; ) {
      const [length, type, dot] = VALUES.find(([v]) => v <= end - at) ?? VALUES[VALUES.length - 1]!;
      const tail = `<duration>${length}</duration>`;
      const shape = `<voice>${voice}</voice><type>${type}</type>${dot ? "<dot/>" : ""}`;
      if (!span) out += `<note><rest/>${tail}${shape}<staff>${staff}</staff></note>`;
      span?.notes.forEach((note, i) => {
        const ties = [...(at > span.start ? ["stop"] : []), ...(at + length < span.end ? ["start"] : [])];
        const position = staff === 2 && note.string !== undefined
          ? `<technical><string>${note.string}</string><fret>${note.fret}</fret></technical>` : "";
        const notations = ties.map((t) => `<tied type="${t}"/>`).join("") + position;
        out += `<note>${i ? "<chord/>" : ""}${pitchXml(note.pitch, flats)}${tail}${ties.map((t) => `<tie type="${t}"/>`).join("")}${shape}<staff>${staff}</staff>${notations ? `<notations>${notations}</notations>` : ""}</note>`;
      });
      at += length;
    }
  };
  let cursor = from;
  for (const span of list.filter((s) => s.end > from && s.start < to)) {
    const begin = Math.max(span.start, from);
    write(cursor, begin);
    write(begin, Math.min(span.end, to), span);
    cursor = Math.min(span.end, to);
  }
  write(cursor, to);
  return out;
}

function tablature(track: Track) {
  const lines = track.tuning.strings.map((midi, i) => {
    const [step = "E", sign] = SHARPS[midi % 12] ?? "E";
    return `<staff-tuning line="${i + 1}"><tuning-step>${step}</tuning-step>${sign ? "<tuning-alter>1</tuning-alter>" : ""}<tuning-octave>${Math.floor(midi / 12) - 1}</tuning-octave></staff-tuning>`;
  }).join("");
  return `<staff-details number="2"><staff-lines>6</staff-lines>${lines}${track.capo ? `<capo>${track.capo}</capo>` : ""}</staff-details>`;
}

export function exportMusicXml(score: Score, title = "Sem título"): string {
  const track = score.tracks[0]!;
  const fifths = score.keyHint?.fifths ?? 0;
  const voices = ([1, 2] as const).map((v) => spans(track.notes.filter((n) => n.voice === v)));
  let previous = "";
  const measures = score.measures.map((m, i) => {
    const end = m.start + m.duration;
    const time = `<time><beats>${m.timeSignature[0]}</beats><beat-type>${m.timeSignature[1]}</beat-type></time>`;
    let head = "";
    if (i === 0) head = `<attributes><divisions>${PPQ}</divisions><key><fifths>${fifths}</fifths></key>${time}<staves>2</staves><clef number="1"><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef><clef number="2"><sign>TAB</sign><line>5</line></clef>${tablature(track)}</attributes>`;
    else if (time !== previous) head = `<attributes>${time}</attributes>`;
    previous = time;
    for (const t of score.tempos.filter((t) => t.tick >= m.start && t.tick < end)) {
      head += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${t.bpm}</per-minute></metronome></direction-type><staff>1</staff><sound tempo="${t.bpm}"/></direction>`;
    }
    const parts = ([1, 2] as const).flatMap((staff) => voices
      .map((list, v) => ({ list, voice: (staff - 1) * 4 + v + 1, v }))
      .filter(({ list, v }) => v === 0 || list.some((s) => s.end > m.start && s.start < end))
      .map(({ list, voice }) => voiceXml(list, m.start, end, voice, staff, fifths < 0)));
    return `<measure number="${i + 1}">${head}${parts.join(`<backup><duration>${m.duration}</duration></backup>`)}</measure>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><work><work-title>${escape(title)}</work-title></work><part-list><score-part id="P1"><part-name>Violão clássico</part-name><part-abbreviation>Vl.</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Violão clássico</instrument-name><instrument-sound>pluck.guitar.nylon-string</instrument-sound></score-instrument><midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>25</midi-program></midi-instrument></score-part></part-list><part id="P1">
${measures.join("\n")}
</part></score-partwise>
`;
}
