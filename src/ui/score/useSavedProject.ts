import { useEffect, useState } from "react";
import { projects } from "../../services/storage";
import { loadPreferences, updatePreferences, type Preferences } from "../../state/preferencesStore";
import { defaultTuning, resolveTuning, tuningToStrings } from "../../core/tuning";
import type { Loaded } from "./Composer";

// O store de preferências substitui o localStorage "salvar-projeto"

export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const [state, setState] = useState<boolean>(false);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // Carrega o interruptor e as preferências de afinação/capo ao montar.
  useEffect(() => {
    let active = true;
    loadPreferences()
      .then((loaded) => {
        if (!active) return;
        setPrefs(loaded);
        setState(loaded.savingEnabled === true);
      })
      .catch(() => {/* mantém desligado e no padrão */});
    return () => { active = false; };
  }, []);

  // Carrega o projeto salvo ao abrir
  useEffect(() => {
    if (ready) return;
    projects.load().then((p) => {
      if (!p) return;
      const { score, tuning, tuningStrings, capo, ...rest } = p;
      setFile({
        ...rest,
        tuning: resolveTuning(tuning, tuningStrings),
        capo: capo ?? 0,
        result: { ok: true, score, warnings: [] },
      });
    }).catch(() => setReady(true)).finally(() => setReady(true));
  }, [ready, setFile]);

  // Grava o projeto a cada mudança, se ativado
  useEffect(() => {
    if (!ready || !state || !file?.result.ok) return;
    const { name, octave, tuning, capo, edits, track, added, removed, lineBreaksAfter, result } = file;
    projects.save({
      name,
      octave,
      tuning: tuning.name,
      tuningStrings: tuningToStrings(tuning),
      capo,
      edits,
      track,
      added,
      removed,
      lineBreaksAfter,
      score: result.score,
    }).then(() => setError(false)).catch(() => setError(true));
  }, [ready, state, file]);

  const toggle = (on: boolean) => {
    setState(on);
    setError(false);
    // Só altera o próprio interruptor; tema, afinação e capo ficam intactos.
    void updatePreferences({ savingEnabled: on });
    if (!on) projects.clear().catch(() => {/* fail */});
  };
  const tuning = prefs ? resolveTuning(prefs.tuningName, prefs.tuningStrings) : defaultTuning();
  return { enabled: state, toggle, error, ready, tuning, capo: prefs?.capo ?? 0 };
}
