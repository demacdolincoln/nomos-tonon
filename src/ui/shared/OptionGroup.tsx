import css from "../app.module.css";

interface Props<T extends string> { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }

export function OptionGroup<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <span className={css.group} role="group" aria-label={label}>
      <span>{label}:</span>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>
      ))}
    </span>
  );
}
