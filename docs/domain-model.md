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

interface Note {
  id: string;
  start: Tick;
  duration: Tick; // pode atravessar a barra de compasso
  pitch: MidiPitch; // altura que soa
  voice: 1 | 2;
  string?: number; // 1 (aguda) a 6
  fret?: number;
  positionSource?: "suggested" | "imported" | "manual";
}
interface Track { name: string; tuning: Tuning; capo: number; notes: Note[] }
interface Measure { start: Tick; duration: Tick; timeSignature: [number, number] }
interface SectionLabel { startMeasure: number; endMeasure: number; text: string }
interface Score {
  measures: Measure[];
  tempos: { tick: Tick; bpm: number }[];
  keyHint?: { fifths: number; minor: boolean }; // o que o arquivo declara; não é verdade
  tracks: Track[];
  sections: SectionLabel[];
}

interface ViewState {
  lineBreaksAfter: number[];
  scoreBackground: "light" | "paper" | "dark" | null;
}
```

## Anotações de cifra (previsto)

`Annotation` representa cifras e anotações por compasso/tempo, parte de `Score` e exportável no MusicXML. Os campos exatos e onde efetivar uma sugestão os grava serão definidos na tarefa 2.3 do roadmap; até lá, a exportação de cifras fica pendente. Rótulos de seção (`SectionLabel`) são exportados como marcas de ensaio (P1).

## Estado de visualização (previsto)

`ViewState` (ADR-003, ADR-010) ainda não existe no código: hoje fundo, tema e seleção vivem em componentes/`localStorage`. A implementação prevista é `src/state/` com stores, `ViewState` persistido junto ao projeto e preferências globais em IndexedDB. `ViewState` nunca é exportado.

## Invariantes

- A partitura contém pelo menos uma trilha válida.
- Cada compasso tem duração coerente.
- Pitches são inteiros MIDI válidos.
- Corda e casa são coerentes com a afinação.
- Capo não altera os pitches persistidos.
- `Score` não contém seleção, prévias, fundo ou quebras de linha.
- `SectionLabel.text` determina sua cor; cor não é persistida.
- Posições manuais têm `positionSource: "manual"`.

- `Note.pitch` é a altura que soa.
- Uma nota pode atravessar compassos; a ligadura é derivada na escrita.

**Como são verificados.** `validateScore` (`src/core/model/validate.ts`) devolve a lista de violações; verifica ainda: altura MIDI inteira de 0 a 127, duração inteira positiva e início inteiro não negativo, voz 1 ou 2, ids únicos, compassos contíguos, nota dentro da partitura e nenhuma nota idêntica a outra (mesma voz, ponto, altura, duração e posição). `addNote`, `editNote` e `shiftOctave` recusam a entrada inválida devolvendo o mesmo array, e a interface só grava a edição que não introduz violação nova.

## Afinação

Trocar a afinação/oitava mantém as alturas. Posições manuais válidas permanecem; posições manuais incompatíveis são recalculadas pelo custo, com aviso e opção de desfazer — nunca em silêncio. A ação explícita "manter casas" continua disponível como operação separada, e "voltar às sugestões" recalcula todas as posições.
