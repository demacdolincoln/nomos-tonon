import { useEffect, useState } from "react";
import { useStore } from "../../state";
import { projects } from "../../services/storage";
import type { Loaded } from "./Composer";

// O store de preferências substitui o localStorage "salvar-projeto"

export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const { value: prefs, set: setPrefs } = useStore("preferencesState");
  const [state, setState] = useState<boolean>(false);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // Carrega estado salvo ao montar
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
    // Atualiza preferências em IndexedDB
    setPrefs({
      theme: on ? "claro" : "sistema",
      scoreBackground: on ? "light" : null,
      tuningName: "Padrão",
      capo: 0,
    });
    if (!on) projects.clear().catch(() => {/* fail */});
  };
  return { enabled: state, toggle, error, ready };
}