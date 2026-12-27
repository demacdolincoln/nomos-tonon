import { useEffect, useState } from "react";
import { useStore } from "../../state";
import { projects } from "../../services/storage";
import type { Loaded } from "./Composer";
import type { Preferences } from "../../state/preferencesStore";

// O store de preferências substitui o localStorage "salvar-projeto"

export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const { value: prefs, set: setPrefs } = useStore("preferencesState");
  const [state, setState] = useState<boolean>(false);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // Carrega estado salvo ao montar (preferências já são lidas pelo useStore)
  useEffect(() => {
    setState(prefs !== null);
  }, [prefs]);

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
    // Atualiza preferências em IndexedDB preservando as escolhas do usuário
    // (tema, afinação e capo) e só alterando o que o interruptor controla.
    const current = (prefs as Preferences | undefined) ?? { theme: "sistema", scoreBackground: null, tuningName: "Padrão", capo: 0 };
    setPrefs({
      ...current,
      theme: on ? current.theme : "sistema",
      scoreBackground: on ? current.scoreBackground ?? "light" : null,
    });
    if (!on) projects.clear().catch(() => {/* fail */});
  };
  return { enabled: state, toggle, error, ready };
}
