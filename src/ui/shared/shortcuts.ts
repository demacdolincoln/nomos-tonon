/** Registro único de atalhos (AGENTS.md, regra 14). */
export const SHORTCUTS = {
  play: { code: "Space", label: "Espaço", action: "tocar ou parar o acorde selecionado, ou a escala" },
  undo: { code: "KeyZ", ctrl: true, label: "Ctrl+Z", action: "desfazer a última edição" },
  redo: { code: "KeyZ", ctrl: true, shift: true, label: "Ctrl+Shift+Z", action: "refazer a última edição desfeita" },
  delete: { code: "Delete", label: "Delete", action: "apagar a nota selecionada" },
  octaveUp: { code: "ArrowUp", ctrl: true, label: "Ctrl+↑", action: "subir a oitava da nota selecionada" },
  octaveDown: { code: "ArrowDown", ctrl: true, label: "Ctrl+↓", action: "descer a oitava da nota selecionada" },
  lineBreak: { code: "Enter", ctrl: true, label: "Ctrl+Enter", action: "quebra de linha após o compasso selecionado" },
  label: { code: "KeyR", label: "R", action: "editar rótulo (seção) do compasso selecionado" },
} as const;
