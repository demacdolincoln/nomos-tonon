import { useEffect, useState } from "react";
import { projects } from "../../services/storage";
import { loadPreferences, updatePreferences, type Preferences } from "../../state/preferencesStore";
import { defaultTuning, resolveTuning } from "../../core/tuning";
import type { Loaded } from "./Composer";
import { fromProject, toProject } from "./savedProject";

// O store de preferências substitui o localStorage "salvar-projeto"

export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const [state, setState] = useState<boolean>(false);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // Carrega preferências e, só com "salvar no navegador" ligado, o projeto.
  useEffect(() => {
    let active = true;
    (async () => {
      let loaded: Preferences | null = null;
      try {
        loaded = await loadPreferences();
      } catch {
        /* mantém desligado e no padrão */
      }
      if (!active) return;
      if (loaded) {
        setPrefs(loaded);
        setState(loaded.savingEnabled === true);
      }
      if (loaded?.savingEnabled === true) {
        try {
          const project = await projects.load();
          if (active && project) setFile(fromProject(project));
        } catch {
          /* sem projeto salvo: segue em branco */
        }
      }
      if (active) setReady(true);
    })();
    return () => { active = false; };
  }, [setFile]);

  // Grava o projeto a cada mudança, se ativado
  useEffect(() => {
    if (!ready || !state || !file?.result.ok) return;
    projects.save(toProject(file)).then(() => setError(false)).catch(() => setError(true));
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
