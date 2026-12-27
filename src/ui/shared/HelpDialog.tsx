import { useCallback, useEffect } from "react";
import { SHORTCUTS, type Shortcut } from "./shortcuts";
import css from "../app.module.css";

type ModeGroup = "Composição" | "Teoria" | "Ambos";

const MODE_LABEL: Record<ModeGroup, string> = {
  Composição: "Composição",
  Teoria: "Teoria",
  Ambos: "Ambos os modos",
};

/** Ordena os atalhos por rótulo para exibição estável. */
function orderedShortcuts(): Shortcut[] {
  return Object.values(SHORTCUTS).sort((a, b) => a.label.localeCompare(b.label));
}

export interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function HelpDialog({ open, onClose }: HelpDialogProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.code === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleKeyDown]);

  if (!open) return null;

  const byMode: Record<ModeGroup, Shortcut[]> = {
    Composição: [],
    Teoria: [],
    Ambos: [],
  };
  for (const s of orderedShortcuts()) {
    if (s.mode === "Ambos") {
      byMode.Ambos.push(s);
    } else {
      byMode[s.mode].push(s);
    }
  }

  return (
    <div
      className={css.helpOverlay}
      role="dialog"
      aria-modal="true"
      aria-label="Atalhos de teclado"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={css.helpPanel} onClick={(e) => e.stopPropagation()}>
        <h2 className={css.helpTitle}>Atalhos de teclado</h2>
        <button type="button" className={css.helpClose} onClick={onClose} aria-label="Fechar">
          ✕
        </button>
        {Object.entries(byMode).map(([mode, items]) => {
          if (items.length === 0) return null;
          return (
            <section key={mode} className={css.helpSection}>
              <h3 className={css.helpModeTitle}>{MODE_LABEL[mode as ModeGroup]}</h3>
              <table className={css.helpTable}>
                <tbody>
                  {items.map((s) => {
                    const modifiers: string[] = [];
                    if (s.ctrl) modifiers.push("Ctrl");
                    if (s.shift) modifiers.push("Shift");
                    const tecla = modifiers.length ? `${modifiers.join("+")}+${s.label}` : s.label;
                    return (
                      <tr key={`${mode}-${s.code}-${s.label}`}>
                        <td className={css.helpKey}>{tecla}</td>
                        <td className={css.helpAction}>{s.action}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </div>
  );
}
