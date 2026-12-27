import css from "../app.module.css";

/** `null` omite a corda do diagrama (nota isolada); -1 é corda abafada e 0 é corda solta. */
export type ChordFret = number | null;

export function ChordDiagram({ name, frets, caption }: { name: string; frets: readonly ChordFret[]; caption?: string }) {
  const used = frets.filter((f): f is number => typeof f === "number" && f > 0);
  const base = Math.max(0, ...used) <= 4 ? 0 : Math.min(...used) - 1;
  const rows = Math.max(4, Math.max(0, ...used) - base);
  const x = (i: number) => 18 + i * 10;
  return (
    <figure className={css.diagram}>
      <svg width="80" viewBox={`0 0 80 ${24 + rows * 12}`} aria-label={`forma ${name}: ${frets.map((f) => (f === null ? "" : f < 0 ? "x" : f)).filter(Boolean).join(" ")}`}>
        {base > 0 && <text x="2" y="26">{base + 1}</text>}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={x(i)} y1="16" x2={x(i)} y2={16 + rows * 12} />
        ))}
        {frets.map((f, i) => {
          if (f === null) return null;
          if (f <= 0) return <text key={i} x={x(i) - 3} y="10">{f < 0 ? "×" : "○"}</text>;
          return <circle key={i} cx={x(i)} cy={10 + (f - base) * 12} r="4" />;
        })}
        {Array.from({ length: rows + 1 }, (_, r) => (
          <line key={r} x1={x(0)} y1={16 + r * 12} x2={x(5)} y2={16 + r * 12} strokeWidth={r === 0 && base === 0 ? 3 : 1} />
        ))}
      </svg>
      <figcaption>{caption ?? `forma de ${name}`}</figcaption>
    </figure>
  );
}
