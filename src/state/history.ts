/**
 * Histórico de edições (desfazer/refazer), em funções puras.
 *
 * `present` é sempre o estado que a interface está mostrando. Quem usa o histórico reconhece
 * um carregamento externo (arquivo novo, importado, aberto) por identidade: se o estado
 * recebido não é o `present`, o histórico recomeça. Isso dispensa flags e efeitos.
 */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

export function startHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

export const canUndo = <T>(h: History<T>): boolean => h.past.length > 0;
export const canRedo = <T>(h: History<T>): boolean => h.future.length > 0;

/** Registra uma edição: o estado atual vai para o passado e o futuro é descartado. */
export function pushHistory<T>(h: History<T>, next: T): History<T> {
  return { past: [...h.past, h.present], present: next, future: [] };
}

/**
 * Troca o estado atual sem registrar edição. Serve a dados que ficam fora do histórico (quebras
 * de linha, ADR-010): o arquivo muda, mas desfazer e refazer continuam valendo.
 */
export function replacePresent<T>(h: History<T>, next: T): History<T> {
  return { ...h, present: next };
}

/** Volta uma edição. `adjust` permite corrigir o estado restaurado (ex.: manter dados fora do histórico). */
export function undoHistory<T>(h: History<T>, adjust: (state: T) => T = (s) => s): History<T> {
  if (!canUndo(h)) return h;
  const previous = h.past[h.past.length - 1]!;
  return { past: h.past.slice(0, -1), present: adjust(previous), future: [h.present, ...h.future] };
}

/** Refaz uma edição desfeita. */
export function redoHistory<T>(h: History<T>, adjust: (state: T) => T = (s) => s): History<T> {
  if (!canRedo(h)) return h;
  const [following, ...rest] = h.future;
  return { past: [...h.past, h.present], present: adjust(following!), future: rest };
}

/**
 * Alinha o histórico com o estado que a interface recebeu.
 * Mesmo estado: preserva. Estado de fora: recomeça. Sem estado: sem histórico.
 */
export function syncHistory<T>(h: History<T> | null, current: T | null): History<T> | null {
  if (current === null) return null;
  if (h !== null && h.present === current) return h;
  return startHistory(current);
}
