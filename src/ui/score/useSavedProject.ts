import { useEffect, useState } from "react";
import { projects } from "../../services/storage";
import { loadPreferences, updatePreferences } from "../../state/preferencesStore";
import type { Loaded } from "./Composer";

// O store de preferências substitui o localStorage "salvar-projeto"

export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const [state, setState] = useState<boolean>(false);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // Carrega o interruptor salvo uma única vez ao montar.
  useEffect(() => {
    let active = true;
    loadPreferences()
      .then((prefs) => { if (active) setState(prefs.savingEnabled === true); })
      .catch(() => {/* mantém desligado */});
    return () => { active = false; };
  }, []);

  // Carrega o projeto salvo ao abrir
  useEffect(() => {
    if (ready) return;
    projects.load().then((p) => {
      if (!p) return;
      const { score, ...rest } = p;
      setFile({ ...rest, result: { ok: true, score, warnings: [] } });
    }).catch(() => setReady(true)).finally(() => setReady(true));
  }, [ready, setFile]);

  // Grava o projeto a cada mudança, se ativado
  useEffect(() => {
    if (!ready || !state || !file?.result.ok) return;
    const { name, octave, tuning, edits, track, added, removed, lineBreaksAfter, result } = file;
    projects.save({ name, octave, tuning, edits, track, added, removed, lineBreaksAfter, score: result.score }).then(() => setError(false)).catch(() => setError(true));
  }, [ready, state, file]);

  const toggle = (on: boolean) => {
    setState(on);
    setError(false);
    // Só altera o próprio interruptor; tema, afinação e capo ficam intactos.
    void updatePreferences({ savingEnabled: on });
    if (!on) projects.clear().catch(() => {/* fail */});
  };
  return { enabled: state, toggle, error, ready };
}
