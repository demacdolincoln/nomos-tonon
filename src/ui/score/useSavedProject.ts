import { useEffect, useState } from "react";
import { projects } from "../../services/storage";
import type { Loaded } from "./Composer";

const KEY = "salvar-projeto";
const enabledAtStart = () => {
  try { return localStorage.getItem(KEY) === "sim"; } catch { return false; }
};

/** Restaura o projeto ao abrir e o grava a cada mudança, se a opção estiver ligada. */
export function useSavedProject(file: Loaded | null, setFile: (f: Loaded) => void) {
  const [enabled, setEnabled] = useState(enabledAtStart);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(!enabled);
  const fail = () => setError(true);

  useEffect(() => {
    if (ready) return;
    projects.load().then((p) => {
      if (!p) return;
      const { score, ...rest } = p;
      setFile({ ...rest, result: { ok: true, score, warnings: [] } });
    }).catch(fail).finally(() => setReady(true));
  }, [ready, setFile]);

  useEffect(() => {
    if (!ready || !enabled || !file?.result.ok) return;
    const { name, octave, tuning, edits, track, added, removed, result } = file;
    projects.save({ name, octave, tuning, edits, track, added, removed, score: result.score }).then(() => setError(false)).catch(fail);
  }, [ready, enabled, file]);

  const toggle = (on: boolean) => {
    setEnabled(on);
    setError(false);
    try { localStorage.setItem(KEY, on ? "sim" : "não"); } catch { fail(); }
    if (!on) projects.clear().catch(fail);
  };
  return { enabled, toggle, error, ready };
}
