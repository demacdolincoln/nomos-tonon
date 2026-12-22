import { useState } from "react";
import { TheoryMode } from "./theory/TheoryMode";
import { ThemeSelect } from "./shell/ThemeSelect";
import css from "./app.module.css";

export function App() {
  const [mode, setMode] = useState<"Teoria" | "Composição">("Teoria");
  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>Nomos Tonōn</h1>
        {(["Teoria", "Composição"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>
        ))}
        <span className={css.end}><ThemeSelect /></span>
      </header>
      {mode === "Teoria" ? <TheoryMode /> : (
        <p className={css.card}>Editor ainda não construído. <a href={`${import.meta.env.BASE_URL}esboco.html`}>Ver o esboço</a>.</p>
      )}
    </main>
  );
}
