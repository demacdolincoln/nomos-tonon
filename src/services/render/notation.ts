import { NotationElement, type Settings } from "@coderline/alphatab";

/**
 * Configura quais elementos de notação o alphaTab desenha.
 *
 * Rótulos de seção (item 7.7) vão no MusicXML como marcas de ensaio (P1) e o alphaTab as lê como
 * marcadores de seção. O texto do rótulo é o do alphaTab (maior e acima da pauta); a sobreposição
 * do app desenha só o colchete. Por isso o marcador nativo precisa ficar visível: não o oculte,
 * ou o rótulo some da pauta.
 */
export function configureNotation(settings: Settings): void {
  settings.notation.elements.set(NotationElement.EffectMarker, true);
}
