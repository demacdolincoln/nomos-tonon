import type { model } from "@coderline/alphatab";

/** Chave estável de uma nota (compasso, voz, batida e altura) no modelo do alphaTab. */
export function outOfTabKey(barIndex: number, voiceIndex: number, beatIndex: number, pitch: number): string {
  return `${barIndex}:${voiceIndex}:${beatIndex}:${pitch}`;
}

/**
 * Notas que estão na pauta de tablatura sem posição técnica (sem corda/casa).
 * O MusicXML exporta essas notas na pauta e na tablatura sem `<technical>`; o alphaTab
 * reconhece a nota da tablatura como não pertencente a uma corda (`!note.isStringed`).
 */
export function outOfTabKeys(score: model.Score): Set<string> {
  const keys = new Set<string>();
  for (const track of score.tracks) {
    for (const staff of track.staves) {
      if (!staff.isStringed || !staff.showTablature) continue;
      for (const bar of staff.bars) {
        for (const voice of bar.voices) {
          for (const beat of voice.beats) {
            for (const note of beat.notes) {
              if (!note.isStringed) {
                keys.add(outOfTabKey(bar.masterBar.index, voice.index, beat.index, note.realValue));
              }
            }
          }
        }
      }
    }
  }
  return keys;
}
