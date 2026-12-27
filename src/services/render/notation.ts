import { NotationElement, type Settings } from "@coderline/alphatab";

/**
 * Configura quais elementos de notação o alphaTab desenha.
 *
 * Rótulos de seção (item 7.7) vão no MusicXML como marcas de ensaio (P1), e o alphaTab as lê
 * como marcadores de seção e as desenha por conta própria. A interface já desenha o rótulo na
 * sobreposição (colchete, cor derivada do texto, edição), então o marcador nativo é ocultado
 * para não aparecer duplicado. Isso só muda o desenho: o MusicXML exportado não é afetado.
 */
export function configureNotation(settings: Settings): void {
  settings.notation.elements.set(NotationElement.EffectMarker, false);
}
