import { signatureSteps } from "../../core/theory/signature";
import css from "../app.module.css";

export function KeySignature({ value }: { value: number }) {
  return (
    <svg className={css.staff} viewBox="0 0 90 40" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="0" x2="90" y1={8 + i * 6} y2={8 + i * 6} />)}
      {signatureSteps(value).map((step, i) => (
        <text key={i} x={6 + i * 11} y={12 + step * 3}>{value > 0 ? "♯" : "♭"}</text>
      ))}
    </svg>
  );
}
