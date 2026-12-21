# Teoria

Todas as operações são funções puras em `src/core/theory/`.
Afinação é parâmetro. Alturas usam MIDI; classes de altura usam C = 0.

## Modos

```ts
const MAJOR = [0,2,4,5,7,9,11];
const MODES = {
  ionian: [0,2,4,5,7,9,11],
  dorian: [0,2,3,5,7,9,10],
  phrygian: [0,1,3,5,7,8,10],
  lydian: [0,2,4,6,7,9,11],
  mixolydian: [0,2,4,5,7,9,10],
  aeolian: [0,2,3,5,7,8,10],
  locrian: [0,1,3,5,6,8,10],
};
```

Vetores: Mi eólio = `[4,6,7,9,11,0,2]`; Ré dórico = `[2,4,5,7,9,11,0]`.

## Grafia e armadura

- Sustenídos: `C C♯ D D♯ E F F♯ G G♯ A A♯ B`.
- Bemóis: `C D♭ D E♭ E F G♭ G A♭ A B♭ B`.
- Regras simplificadas ficam em P5 até decisão registrada.
- Armadura positiva usa sustenidos; negativa, bemóis.

Vetores: Mi eólio `n = 1`, Fá jônio `n = -1`, Dó jônio `n = 0`, Ré jônio `n = 2`.

## Acordes diatônicos

Para cada grau: terça `scale[(i+2)%7]` e quinta `scale[(i+4)%7]`.

- Maior `(4,7)`, menor `(3,7)`, diminuto `(3,6)`, aumentado `(4,8)`.
- Vetores de referência: C jônio `C Dm Em F G Am B°`; E eólio `Em F♯° G Am Bm C D`.

Funções T/S/D existem somente para jônio e eólio.

## Dominantes secundários e empréstimo modal

- Dominante secundário: acorde maior com sétima menor na raiz `(scale[i] + 7) % 12`, exceto grau 0 e acordes diminutos/aumentados.
- Modos de terça maior emprestam do eólio nos graus iv, ♭VI e ♭VII.
- Modos de terça menor emprestam do jônio nos graus I, IV e V.

## Círculo

- Índice externo por quintas: `(pc * 7) % 12`.
- Tônica menor interna: `(((r + 3) % 12) * 7) % 12`.
- No círculo tonal, índice cromático é o próprio pc.
- Escala vira polígono: tom usa linha cheia; semitom usa tracejada.

Vetores: E maior externo 4; E menor interno 1; C maior externo 0; A menor interno 0.

## Braço

Entrada `Tuning.strings`, corda 1 à mais aguda, até a casa 15.

Sistemas:

- Todas as notas.
- Pentatônica.
- 3 ou 2 notas por corda.
- CAGED aproximado.
- Exibir escala, tríade ou fundamental.

Afinação é parâmetro em todas as formas móveis.

## Composição

- Detecção de tom: histograma por duração e perfis maior/menor; resultado é sugestão.
- Acorde por compasso: tríades e tétrades candidatas.
- Próximos acordes: função harmônica e razão.
- Dificuldade: extensão, saltos e trocas de corda.
- Nota fora da escala gera aviso, nunca bloqueio.
