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
- Mudar a afinação ou o capo não altera notas ou pitches.
- Posição manual tenta manter a mesma corda com a casa ajustada; se não couber, volta a ser sugerida pelo algoritmo.
- Nota inalcançável fica sem corda e casa (fora da tablatura) e é sinalizada.
- MIDI não fornece corda ou casa.

## Algoritmo (primeira versão)

1. Agrupar as notas por início. Cada grupo recebe até 200 candidatos: uma posição por nota, cordas distintas, extensão máxima de 4 casas (cordas soltas não contam). Casas de 0 a 19, relativas ao capo.
2. Programação dinâmica (Viterbi). Custo do candidato: `0,15 × soma das casas + extensão`, mais `0,3` por casa acima da 7ª. Custo da troca: distância entre as posições da mão (menor casa pressionada); grupos só com cordas soltas mantêm a posição anterior.
3. Grupo sem candidato (nota fora do alcance ou acorde impossível) fica sem corda e casa e é sinalizado como nota fora da tablatura, mantendo a altura na partitura.

### Mudança de afinação, capo ou oitava

- Trocar afinação/capo preserva as alturas.
- Posição manual: permanece se ainda soa a nota; senão ajusta a casa na mesma corda; se não couber, deixa de ser restrição e o Viterbi escolhe a nova corda/casa.
- Oitava global muda a altura e recalcula a posição contra a afinação/capo/braço atuais.
- Posição manual sem candidato na nova configuração não é preservada à força: a nota fica fora da tablatura, com aviso e desfazer.
- “Voltar às sugestões” é ação explícita do usuário sobre a tablatura: limpa `edits` e recalcula todas as posições, com desfazer.

Limitações: não considera dedos, notas ainda soando nem ligados. Os pesos são iniciais.

4. Usar uma corda em que uma nota anterior ainda soa acrescenta custo `2`.

## Notas repetidas (P7)

Sem preferência fixa por corda mais aguda ou mais grave: o custo decide. A fórmula exata desse custo será definida e aprovada em tarefa própria antes de codificar.

## Dificuldade por compasso (item 7.12)

Calculada sobre as posições já sugeridas ou manuais (notas sem corda/casa são ignoradas):

- **span:** maior diferença entre a menor e a maior casa pressionada num mesmo ataque;
- **saltos de mão:** soma das distâncias entre a menor casa pressionada de ataques consecutivos;
- **trocas de corda:** número de vezes em que o conjunto de cordas atacadas muda entre ataques consecutivos.

Pontuação inicial = `1,5 × span + 0,5 × saltos + 0,5 × trocas de corda`; até 4,5 é **Baixa**, até 7 é **Média**, acima disso é **Alta**. Pesos e limiares iniciais, a validar.
