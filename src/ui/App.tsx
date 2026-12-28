import { useState } from "react";
import { TheoryMode } from "./theory/TheoryMode";
import { ThemeSelect } from "./shell/ThemeSelect";
import { Composer, type Loaded } from "./score/Composer";
import { useSavedProject } from "./score/useSavedProject";
import { HelpDialog } from "./shared/HelpDialog";
import { createBlankScore } from "../core/model/blank";
import { keySignature } from "../core/theory/harmony";
import type { Mode } from "../core/theory/theory";
import type { Tuning } from "../core/model/score";
import css from "./app.module.css";

function toLoaded(
  score: ReturnType<typeof createBlankScore>,
  name: string,
  tuning: Tuning,
  capo: number,
): Loaded {
  return {
    name,
    result: { ok: true, score, warnings: [] },
    octave: "original",
    tuning,
    capo,
    edits: {},
  };
}

export function App() {
  const [mode, setMode] = useState<"Teoria" | "Composição">("Teoria");
  const [file, setFile] = useState<Loaded | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const saving = useSavedProject(file, setFile);

  const newBlank = () => {
    setMode("Composição");
    setFile(toLoaded(createBlankScore(), "Nova composição", saving.tuning, saving.capo));
  };

  /** "Levar tom, modo e escala para a composição": cria já com o tom/modo da Teoria. */
  const takeToComposition = (tonic: number, m: Mode) => {
    const score = createBlankScore();
    score.keyHint = {
      fifths: keySignature(tonic, m),
      minor: ["dorian", "phrygian", "aeolian", "locrian"].includes(m),
    };
    setMode("Composição");
    setFile(toLoaded(score, "Nova composição", saving.tuning, saving.capo));
  };

  return (
    <main className={css.page}>
      <header className={css.header}>
        <button
          type="button"
          className={css.iconButton}
          onClick={() => setHelpOpen(true)}
          aria-label="Atalhos de teclado"
          title="Atalhos de teclado"
        >
          <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="12" height="12" rx="1" />
            <path d="M4 6h2M8 6h2M12 6h2M4 10h2M8 10h2M12 10h2" />
          </svg>
        </button>
        <h1>Nomos Tonōn</h1>
        {(["Teoria", "Composição"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>
        ))}
        <span className={css.end}><ThemeSelect /></span>
      </header>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      {mode === "Teoria" ? (
        <TheoryMode onTakeToComposition={takeToComposition} />
      ) : saving.ready ? (
        <Composer
          file={file}
          onLoad={setFile}
          saving={saving}
          onNewBlank={newBlank}
          initialTuning={saving.tuning}
          initialCapo={saving.capo}
        />
      ) : (
        <p className={css.card}>Abrindo o projeto salvo…</p>
      )}
    </main>
  );
}
