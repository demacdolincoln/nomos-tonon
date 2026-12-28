import type { Note, Tuning } from "../../core/model/score";
import { MAX_FRET } from "../../core/fingering/suggest";
import { fretboardHighlight } from "../../core/fingering/fretboard";
import { midiToNoteName } from "../../core/tuning";
import css from "../app.module.css";

interface Props {
  notes: readonly Note[];
  tuning: Tuning;
}

/** Faixa do braço na Composição: região de casas e posições das notas selecionadas (item 7.13). */
export function ComposerFretboard({ notes, tuning }: Props) {
  const highlight = fretboardHighlight(notes, MAX_FRET);
  const first = highlight?.first ?? -1;
  const last = highlight?.last ?? -1;
  const inRegion = (fret: number) => highlight !== null && fret >= first && fret <= last;
  // Corda 1 (aguda) no topo, como nas formas do modo Teoria.
  const rows = tuning.strings
    .map((open, i) => ({ string: 6 - i, open }))
    .reverse();
  const frets = Array.from({ length: MAX_FRET + 1 }, (_, fret) => fret);

  return (
    <section className={`${css.card} ${css.fretboardStrip}`}>
      <p className={css.fretboardTitle}>
        {highlight ? `Braço: casas ${first} a ${last} realçadas` : "Braço"}
      </p>
      <div className={css.scroll}>
        <table className={`${css.neck} ${css.stripNeck}`} aria-label="braço sincronizado com a seleção">
          <tbody>
            {rows.map(({ string, open }) => (
              <tr key={string}>
                <th aria-label={`corda ${string}`}>{midiToNoteName(open).replace(/\d+$/, "")}</th>
                {frets.map((fret) => {
                  const seen = new Set<number>();
                  const markers = (highlight?.markers ?? []).filter((m) => {
                    if (m.string !== string || m.fret !== fret || seen.has(m.note.voice)) return false;
                    seen.add(m.note.voice);
                    return true;
                  });
                  return (
                    <td key={fret} data-nut={fret === 0 || undefined} className={inRegion(fret) ? css.region : undefined}>
                      {markers.map((marker) => (
                        <span
                          key={marker.note.id}
                          className={marker.note.voice === 1 ? css.fretMarker1 : css.fretMarker2}
                          aria-label={`corda ${string}, casa ${fret}, voz ${marker.note.voice}`}
                          title={`${midiToNoteName(marker.note.pitch)} · corda ${string}, casa ${fret} · voz ${marker.note.voice}`}
                        >{marker.note.voice}</span>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th />
              {frets.map((fret) => (
                <th key={fret} className={inRegion(fret) ? css.region : undefined}>{fret}</th>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {!highlight && <p className={css.legend}>Selecione um compasso para ver as casas usadas.</p>}
    </section>
  );
}
