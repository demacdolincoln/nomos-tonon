import { useEffect, useState } from "react";
import { OptionGroup } from "../shared/OptionGroup";

type Theme = "sistema" | "claro" | "escuro";
const KEY = "tema";

function stored(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    return value === "claro" || value === "escuro" ? value : "sistema";
  } catch {
    return "sistema";
  }
}

export function ThemeSelect() {
  const [theme, setTheme] = useState<Theme>(stored);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "sistema") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme === "claro" ? "light" : "dark");
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // sem armazenamento: o tema vale só nesta sessão
    }
  }, [theme]);
  return <OptionGroup label="tema" options={["sistema", "claro", "escuro"]} value={theme} onChange={setTheme} />;
}
