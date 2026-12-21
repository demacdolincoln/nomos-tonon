# Modelo de domínio

## Convencoes

- PPQ: 480 ticks por semínima.
- BPM em tempo.
- Pitch MIDI; C4 = 60.
- Classe de altura de 0 a 11, com C = 0.
- Afinação recebe `Tuning` e é sempre parámetro das operações.

## Tipos principais

```ts
type PitchClass = number;
type MidiPitch = number;
type Tick = number;

interface Tuning {
  name: string;
  strings: number[]; // MIDI, da corda 6 à 1
}

interface Track {
  tuning: Tuning;
  capo: number;
  // vozes, notas e posições
}

interface SectionLabel {
  startMeasure: number;
  endMeasure: number;
  text: string;
}

interface Score {
  measures: unknown[];
  tracks: Track[];
  sections: SectionLabel[];
  // demais campos definidos na implementação
}

interface ViewState {
  lineBreaksAfter: number[];
  scoreBackground: "light" | "paper" | "dark" | null;
}
```

## Invariantes

- A partitura contém pelo menos uma trilha válida.
- Cada compasso tem duração coerente.
- Pitches são inteiros MIDI válidos.
- Corda e casa são coerentes com a afinação.
- Capo não altera os pitches persistidos.
- `Score` não contém seleção, prévias, fundo ou quebras de linha.
- `SectionLabel.text` determina sua cor; cor não é persistida.
- Posições manuais têm `positionSource: "manual"`.

## Afinação

Trocar a afinação mantém alturas e recalcula posições sugeridas. Posições manuais não são alteradas silenciosamente. Uma operação explícita pode manter casas após sinalizar incompatibilidades.
