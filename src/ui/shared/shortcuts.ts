/** Registro único de atalhos (AGENTS.md, regra 14; ui-spec seção 6). */
export type ShortcutMode = "Composição" | "Teoria" | "Ambos";

export interface Shortcut {
  /** Código de tecla do teclado (KeyboardEvent.code). */
  code: string;
  /** Se true, requer Ctrl pressionado. */
  ctrl?: boolean;
  /** Se true, requer Shift pressionado. */
  shift?: boolean;
  /** Rótulo exibido na tela de ajuda (ex.: "Espaço", "Ctrl+Z", "R"). */
  label: string;
  /** Descrição da ação. */
  action: string;
  /** Modo em que o atalho é válido. */
  mode: ShortcutMode;
}

export const SHORTCUTS = {
  play: { code: "Space", label: "Espaço", action: "tocar ou pausar a reprodução", mode: "Composição" },
  undo: { code: "KeyZ", ctrl: true, label: "Ctrl+Z", action: "desfazer a última edição", mode: "Composição" },
  redo: { code: "KeyZ", ctrl: true, shift: true, label: "Ctrl+Shift+Z", action: "refazer a última edição desfeita", mode: "Composição" },
  delete: { code: "Delete", label: "Delete", action: "apagar a nota selecionada", mode: "Composição" },
  octaveUp: { code: "ArrowUp", ctrl: true, label: "Ctrl+↑", action: "subir a oitava da nota selecionada (edição) ou das notas dos compassos selecionados (seleção)", mode: "Composição" },
  octaveDown: { code: "ArrowDown", ctrl: true, label: "Ctrl+↓", action: "descer a oitava da nota selecionada (edição) ou das notas dos compassos selecionados (seleção)", mode: "Composição" },
  lineBreak: { code: "Enter", ctrl: true, label: "Ctrl+Enter", action: "quebra de linha após o compasso selecionado", mode: "Composição" },
  label: { code: "KeyR", label: "R", action: "editar rótulo (seção) do compasso ou trecho selecionado", mode: "Composição" },
  voice1: { code: "Digit1", label: "1", action: "voz ativa 1", mode: "Composição" },
  voice2: { code: "Digit2", label: "2", action: "voz ativa 2", mode: "Composição" },
  stringUp: { code: "ArrowUp", label: "↑", action: "trocar corda", mode: "Composição" },
  stringDown: { code: "ArrowDown", label: "↓", action: "trocar corda", mode: "Composição" },
  confirm: { code: "Enter", label: "Enter", action: "efetivar sugestão", mode: "Composição" },
  cancel: { code: "Escape", label: "Esc", action: "descartar sugestão / limpar seleção / limpar acorde", mode: "Ambos" },
  moveLeft: { code: "ArrowLeft", label: "←", action: "mover nota (composição) / trocar posição no braço (teoria)", mode: "Ambos" },
  moveRight: { code: "ArrowRight", label: "→", action: "mover nota (composição) / trocar posição no braço (teoria)", mode: "Ambos" },
  chord1: { code: "Digit1", label: "1", action: "selecionar acorde 1 do campo harmônico", mode: "Teoria" },
  chord2: { code: "Digit2", label: "2", action: "selecionar acorde 2 do campo harmônico", mode: "Teoria" },
  chord3: { code: "Digit3", label: "3", action: "selecionar acorde 3 do campo harmônico", mode: "Teoria" },
  chord4: { code: "Digit4", label: "4", action: "selecionar acorde 4 do campo harmônico", mode: "Teoria" },
  chord5: { code: "Digit5", label: "5", action: "selecionar acorde 5 do campo harmônico", mode: "Teoria" },
  chord6: { code: "Digit6", label: "6", action: "selecionar acorde 6 do campo harmônico", mode: "Teoria" },
  chord7: { code: "Digit7", label: "7", action: "selecionar acorde 7 do campo harmônico", mode: "Teoria" },
} as const satisfies Record<string, Shortcut>;
