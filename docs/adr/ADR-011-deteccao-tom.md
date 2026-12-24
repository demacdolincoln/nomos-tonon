# ADR-011: Detecção de tom e sugestões de composição

Status: proposta
Data: 2026-12-24

## Contexto

O M12 prevê detecção de tom, acordes por compasso, próximos acordes e dificuldade, sempre como sugestão. O tom declarado em arquivo é pista, nunca verdade. As funções de partida estão em `docs/theory.md` §9.

## Opções

1. Perfis de Krumhansl-Schmuckler (histograma ponderado por duração) e candidatos diatônicos/empréstimos para acordes, com pontuação e razão.
2. Biblioteca externa de análise harmônica.

## Decisão (a detalhar na tarefa 10.1)

Opção 1, em `core/theory` puro. A tarefa 10.1 deve fixar os perfis, os candidatos de acorde, as razões e os critérios de teste antes do código.

## Consequências

- O resultado é sempre lista ordenada (sugestão), nunca sobrescreve `Score` nem a armadura declarada.
- Efetivar um acorde grava a cifra (`Annotation`) e um bloco de acompanhamento na voz 2, do tempo 1 ao fim do compasso, sem sobrescrever notas existentes, desfazível (P2).
- Descartar não altera o modelo.

## Verificação

Testes com vetores de `docs/theory.md` §9 e peças de exemplo; o teste de regressão não trata fixture como especificação.
