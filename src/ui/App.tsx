import { useState } from "react";
import { TheoryMode } from "./theory/TheoryMode";
import { ThemeSelect } from "./shell/ThemeSelect";
import { Composer, type Loaded } from "./score/Composer";
import { useSavedProject } from "./score/useSavedProject";
import css from "./app.module.css";

export function App() {
  const [mode, setMode] = useState<"Teoria" | "Composição">("Teoria");
  const [file, setFile] = useState<Loaded | null>(null);
  const saving = useSavedProject(file, setFile);
  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>Nomos Tonōn</h1>
        {(["Teoria", "Composição"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>
        ))}
        <span className={css.end}><ThemeSelect /></span>
      </header>
      {mode === "Teoria" ? <TheoryMode /> : saving.ready ? <Composer file={file} onLoad={setFile} saving={saving} />
        : <p className={css.card}>Abrindo o projeto salvo…</p>}
    </main>
  );
}
