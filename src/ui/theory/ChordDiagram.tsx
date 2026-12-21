import css from "../app.module.css";

export function ChordDiagram({ name, frets }: { name: string; frets: number[] }) {
  const used = frets.filter((f) => f > 0);
  const base = Math.max(0, ...used) <= 4 ? 0 : Math.min(...used) - 1;
  const rows = Math.max(4, Math.max(0, ...used) - base);
  const x = (i: number) => 18 + i * 10;
  return (
    <figure className={css.diagram}>
      <svg width="80" viewBox={`0 0 80 ${24 + rows * 12}`} aria-label={`forma ${name}: ${frets.map((f) => (f < 0 ? "x" : f)).join(" ")}`}>
        {base > 0 && <text x="2" y="26">{base + 1}</text>}
        {frets.map((f, i) => (
          <g key={i}>
            <line x1={x(i)} y1="16" x2={x(i)} y2={16 + rows * 12} />
            {f <= 0 && <text x={x(i) - 3} y="10">{f < 0 ? "×" : "○"}</text>}
            {f > 0 && <circle cx={x(i)} cy={10 + (f - base) * 12} r="4" />}
          </g>
        ))}
        {Array.from({ length: rows + 1 }, (_, r) => (
          <line key={r} x1={x(0)} y1={16 + r * 12} x2={x(5)} y2={16 + r * 12} strokeWidth={r === 0 && base === 0 ? 3 : 1} />
        ))}
      </svg>
      <figcaption>forma de {name}</figcaption>
    </figure>
  );
}
