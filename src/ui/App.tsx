import { useState } from "react";
import { TheoryMode } from "./theory/TheoryMode";
import { ThemeSelect } from "./shell/ThemeSelect";
import { Composer, type Loaded } from "./score/Composer";
import { useSavedProject } from "./score/useSavedProject";
import { createBlankScore } from "../core/model/blank";
import { keySignature } from "../core/theory/harmony";
import type { Mode } from "../core/theory/theory";
import css from "./app.module.css";

function toLoaded(score: ReturnType<typeof createBlankScore>, name: string): Loaded {
  return {
    name,
    result: { ok: true, score, warnings: [] },
    octave: "original",
    tuning: "Padrão",
    edits: {},
  };
}

export function App() {
  const [mode, setMode] = useState<"Teoria" | "Composição">("Teoria");
  const [file, setFile] = useState<Loaded | null>(null);
  const saving = useSavedProject(file, setFile);

  const newBlank = () => {
    setMode("Composição");
    setFile(toLoaded(createBlankScore(), "Nova composição"));
  };

  /** "Levar tom, modo e escala para a composição": cria já com o tom/modo da Teoria. */
  const takeToComposition = (tonic: number, m: Mode) => {
    const score = createBlankScore();
    score.keyHint = {
      fifths: keySignature(tonic, m),
      minor: ["dorian", "phrygian", "aeolian", "locrian"].includes(m),
    };
    setMode("Composição");
    setFile(toLoaded(score, "Nova composição"));
  };

  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>Nomos Tonōn</h1>
        {(["Teoria", "Composição"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>
        ))}
        <span className={css.end}><ThemeSelect /></span>
      </header>
      {mode === "Teoria" ? (
        <TheoryMode onTakeToComposition={takeToComposition} />
      ) : saving.ready ? (
        <Composer file={file} onLoad={setFile} saving={saving} onNewBlank={newBlank} />
      ) : (
        <p className={css.card}>Abrindo o projeto salvo…</p>
      )}
    </main>
  );
}
