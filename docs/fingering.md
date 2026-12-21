# Digitação sugerida

## Entrada

- Afinação de seis cordas, da corda mais grave à mais aguda no dado interno.
- Casa máxima configurável, inicialmente até 15.
- Capo da trilha.
- Modelo de nota com voz e altura MIDI.

## Objetivo

Sugerir corda e casa sem alterar posições manuais silenciosamente. Acordes e notas podem gerar múltiplas candidaturas.

## Sistemas

- Todas as notas.
- Pentatônica.
- Três notas por corda.
- CAGED aproximado.

As regras detalhadas estão em `theory.md`, seção 7.

## Critérios

- Extensão da mão.
- Saltos de posição.
- Troca de corda.
- Reuso de dedos ou cordas vazias.
- Compatibilidade com a afinação.

Limitar candidatos a aproximadamente 200 posições em acordes densos.

## Invariantes

- Posições sugeridas são válidas para a afinação atual.
- Mudar a afinação não altera notas ou pitches.
- Posição manual incompatível é sinalizada.
- MIDI não fornece corda ou casa.
