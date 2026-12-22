import { beamGroups, measureRhythm, type Item, type Span } from "../../core/model/rhythm";
import type { Measure } from "../../core/model/score";
import css from "../app.module.css";

export const timeX = (tick: number, m: Measure): number => 8 + ((tick - m.start) / m.duration) * 205;
const flags = (length: number) => (length >= 480 ? 0 : length >= 240 ? 1 : length >= 120 ? 2 : 3);

function Rest({ item, x, y }: { item: Item; x: number; y: number }) {
  if (item.length >= 960) {
    return <rect x={x - 4} y={item.length >= 1920 ? y - 4 : y} width="9" height="4" />;
  }
  if (item.length >= 480) return <path className={css.stroke} d={`M${x - 2} ${y - 7}l5 5l-4 4l4 4q-6 -2 -4 4`} />;
  return (
    <g>
      <path className={css.stroke} d={`M${x + 3} ${y - 4}l-4 11`} />
      {Array.from({ length: flags(item.length) }, (_, i) => <circle key={i} cx={x - 2 + -i} cy={y - 3 + i * 4} r="1.8" />)}
    </g>
  );
}

/** Com duas vozes: melodia acima da tablatura e baixo abaixo. */
export function Rhythm({ voices, measure }: { voices: readonly Span[][]; measure: Measure }) {
  const end = measure.start + measure.duration;
  const [beats, unit] = measure.timeSignature;
  const beat = unit === 8 && beats % 3 === 0 ? 720 : 1920 / unit;
  return (
    <g className={css.rhythm}>
      {voices.map((list, voice) => {
        if (voice === 1 && !list.some((s) => s.end > measure.start && s.start < end)) return null;
        const items = measureRhythm(list, measure.start, end);
        const groups = beamGroups(items, measure.start, beat);
        const beamed = new Set(groups.flat());
        const up = voice === 0 && voices[1]!.length > 0;
        const tip = up ? -6 : 101;
        const base = up ? 8 : 82;
        const step = up ? 4 : -4;
        return (
          <g key={voice}>
            {items.map((item) => {
              const x = timeX(item.start, measure);
              if (item.rest) return voice === 1 ? null : <Rest key={item.start} item={item} x={x} y={(base + tip) / 2} />;
              return (
                <g key={item.start}>
                  {item.length < 1920 && <line x1={x} x2={x} y1={item.length >= 960 ? (base + tip) / 2 : base} y2={tip} />}
                  {item.length >= 1920 && <circle className={css.stroke} cx={x} cy={tip} r="3" />}
                  {!beamed.has(item) && Array.from({ length: flags(item.length) }, (_, i) =>
                    <path key={i} className={css.stroke} d={`M${x} ${tip + i * step}q6 ${step / 2} 5 ${step * 2}`} />)}
                  {item.dot && <circle cx={x + 5} cy={tip - step} r="1.5" />}
                  {item.tieNext && <path className={css.stroke} d={`M${x + 1} ${tip + (up ? -1 : 1)}q10 ${up ? -5 : 5} 20 0`} />}
                </g>
              );
            })}
            {groups.map((group) => [1, 2, 3].map((level) => group.map((item, i) => {
              if (flags(item.length) < level) return null;
              const next = group[i + 1];
              const x = timeX(item.start, measure);
              // barra até a vizinha; senão, um toco voltado para o grupo
              const joined = next && flags(next.length) >= level;
              const previous = group[i - 1];
              if (!joined && previous && flags(previous.length) >= level) return null;
              const to = joined ? timeX(next.start, measure) : x + (next ? 5 : -5);
              return <line key={`${item.start}-${level}`} className={css.beam} x1={x} x2={to}
                y1={tip + (level - 1) * step} y2={tip + (level - 1) * step} />;
            })))}
          </g>
        );
      })}
    </g>
  );
}
