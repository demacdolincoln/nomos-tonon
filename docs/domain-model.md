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
type Mode = "ionian" | "dorian" | "phrygian" | "lydian" | "mixolydian" | "aeolian" | "locrian";
interface KeyHint {
  fifths: number;
  minor: boolean;
  mode?: Mode; // modo grego quando conhecido; ausente = jônio/eólio por minor
}
interface Score {
  measures: Measure[];
  tempos: { tick: Tick; bpm: number }[];
  keyHint?: KeyHint; // o que o arquivo declara ou o tom/modo escolhido; não é verdade
  tracks: Track[];
  sections: SectionLabel[];
}

interface ViewState {
  scoreBackground: "light" | "paper" | "dark" | null;
}
```

## Anotações de cifra

`Annotation` (`measure`, `tick`, `text`) representa cifras e anotações por compasso/tempo, parte de `Score`, e é exportada no MusicXML como `<direction><words>` acima da pauta (feito no item 2.3). Rótulos de seção (`SectionLabel`) são exportados como marcas de ensaio (P1).

## Estado de visualização

`ViewState` (ADR-003, ADR-010) vive em `src/state/viewStore.ts` (IndexedDB, chave `viewState`/`atual`), com `scoreBackground` normalizado por `normalizeViewState`. As quebras de linha são estado visual do projeto (`Project.lineBreaksAfter`, ADR-010/2.8), não de `Score`. A seleção e as prévias ficam em memória (`src/state/selectionStore.ts`, `useSelection`), sem persistência. As preferências globais (tema, afinação, capo e "salvar no navegador") ficam em `preferencesStore`. Nenhum deles é exportado; `Score` continua sem seleção, prévias, fundo ou quebras de linha.

## Invariantes

- A partitura contém pelo menos uma trilha válida.
- Cada compasso tem duração coerente.
- Pitches são inteiros MIDI válidos.
- Corda e casa são coerentes com a afinação.
- Capo não altera os pitches persistidos.
- `Score` não contém seleção, prévias, fundo ou quebras de linha.
- `SectionLabel.text` determina sua cor; cor não é persistida.
- Posições manuais têm `positionSource: "manual"`.
- Nota sem `string`/`fret` permanece válida na partitura: representa nota fora da tablatura (inalcançável na afinação/capo atuais).

- `Note.pitch` é a altura que soa.
- Uma nota pode atravessar compassos; a ligadura é derivada na escrita.
- `keyHint.mode` é opcional (ADR-016): quando ausente, o modo é jônio se `minor` for falso e eólio se verdadeiro; `fifths` e `minor` continuam representando a armadura do relativo maior/menor.

**Como são verificados.** `validateScore` (`src/core/model/validate.ts`) devolve a lista de violações; verifica ainda: altura MIDI inteira de 0 a 127, duração inteira positiva e início inteiro não negativo, voz 1 ou 2, ids únicos, compassos contíguos, nota dentro da partitura e nenhuma nota idêntica a outra (mesma voz, ponto, altura, duração e posição). `addNote`, `editNote` e `shiftOctave` recusam a entrada inválida devolvendo o mesmo array, e a interface só grava a edição que não introduz violação nova.

## Afinação

Trocar a afinação ou o capo mantém as alturas das notas: C3 continua C3. Para cada posição manual:

1. se a posição ainda soa a altura da nota, permanece;
2. senão, tenta-se a mesma corda com a casa ajustada para soar a mesma altura;
3. se a mesma corda não comporta a nota, a restrição manual deixa de valer e o algoritmo de sugestão escolhe a nova corda/casa considerando o contexto da frase;
4. se nenhuma corda/posição alcança a nota (por exemplo, capo acima da nota ou fora do braço), a nota continua na partitura, mas fica sem `string`/`fret` — fora da tablatura —, é sinalizada ao usuário e não soa no playback. O MusicXML continua exportando a nota na pauta para o MuseScore lidar com ela. Se afinação/capo voltarem a permitir, ela volta a receber posição pela sugestão.

A adaptação passa pelo histórico (aviso e opção de desfazer, nunca descarte silencioso). A oitava global (±12) muda a altura de propósito; depois a posição é recalculada contra o braço real do violão com a afinação e o capo vigentes. Não existe a operação “manter casas” (preservar corda/casa mudando a altura).

“Voltar às sugestões” é uma ação explícita do usuário sobre a tablatura (botão ou menu de contexto), nunca automática: limpa todas as posições manuais e deixa a sugestão recalcular todas as posições, com desfazer.
