import { useEffect, useState } from "react";
import { OptionGroup } from "../shared/OptionGroup";
import { loadPreferences, updatePreferences, type Theme } from "../../state/preferencesStore";

export function ThemeSelect() {
  const [state, setState] = useState<Theme>("sistema");

  // Lê o tema salvo uma única vez ao montar.
  useEffect(() => {
    let active = true;
    loadPreferences()
      .then((prefs) => { if (active) setState(prefs.theme); })
      .catch(() => {/* mantém o padrão */});
    return () => { active = false; };
  }, []);

  // Aplica o tema ao documento. Não grava nada aqui (evita loop).
  useEffect(() => {
    const root = document.documentElement;
    if (state === "sistema") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", state === "claro" ? "light" : "dark");
  }, [state]);

  const changeTheme = (theme: Theme) => {
    setState(theme);
    // Persiste só o tema, preservando afinação, capo e "salvar no navegador".
    void updatePreferences({ theme });
  };

  return <OptionGroup label="tema" options={["sistema", "claro", "escuro"]} value={state} onChange={changeTheme} />;
}