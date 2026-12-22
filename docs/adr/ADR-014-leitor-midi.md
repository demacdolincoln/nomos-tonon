# ADR-014: Leitor de MIDI próprio

Status: proposta
Data: 2026-12-22

## Contexto
O M1 precisa ler MIDI no núcleo puro.

## Opções
1. Leitor próprio: pequeno, sem dependência, erros tipados sob controle.
2. Biblioteca: menos código, mas dependência nova.

## Decisão
Leitor próprio em `core/formats/midi.ts`.

## Consequências
Lê formatos 0 e 1 com tempo em PPQ. Formato 2 e SMPTE são recusados.

## Verificação
`tests/core/midi.test.ts`, com arquivos montados nos próprios testes.
