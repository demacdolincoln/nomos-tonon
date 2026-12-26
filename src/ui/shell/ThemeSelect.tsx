import { useEffect, useState } from "react";
import { useStore } from "../../state";
import { OptionGroup } from "../shared/OptionGroup";

type Theme = "sistema" | "claro" | "escuro";

export function ThemeSelect() {
  const { value: savedPrefs, set: setPrefs } = useStore("preferencesState");
  const [state, setState] = useState<Theme>("sistema");

  // Lê o tema das preferências em IndexedDB ao montar (setPrefs é estável)
  useEffect(() => {
    const prefs = savedPrefs as { theme?: "sistema" | "claro" | "escuro" } | undefined;
    const t = prefs ? (prefs.theme === "sistema" ? "sistema" : prefs.theme ?? "sistema") : "sistema";
    setState(t);
  }, [savedPrefs]);

  useEffect(() => {
    const root = document.documentElement;
    if (state === "sistema") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", state === "claro" ? "light" : "dark");
    // Persiste em IndexedDB
    setPrefs({
      theme: state,
      scoreBackground: null,
      tuningName: "Padrão",
      capo: 0,
    });
  }, [state, setPrefs]);

  return <OptionGroup label="tema" options={["sistema", "claro", "escuro"]} value={state} onChange={setState} />;
}