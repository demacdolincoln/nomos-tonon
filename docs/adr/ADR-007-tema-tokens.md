# ADR-007: Tema e tokens de cor

Status: aceita
Data: 2026-12-24

## Contexto

A interface tem tema claro e escuro, e a partitura tem três fundos (claro, papel, escuro), derivados do viridis. Cor nunca pode ser a única informação.

## Opções

1. Tokens CSS com contextos claro/escuro/papel, aplicados por `data-theme` e `data-score-bg`.
2. Cores por componente com valores próprios.

## Decisão

Opção 1. `src/ui/styles/tokens.css` é a fonte única. `data-theme="light|dark"` na raiz; sem atributo, segue `prefers-color-scheme`. `data-score-bg="light|paper|dark"` no cartão da partitura redefine os mesmos tokens localmente. Fundo padrão: claro no tema claro, papel no escuro; escolha manual persiste e deixa de seguir o tema.

## Consequências

- Cores de grau vêm de função pura (`degreeColors`), com número, contorno e anel duplo na tônica.
- O teste automático de contraste lê `tokens.css` (item 11.6).
- Corrigir a sincronização de cores do alphaTab com tema e fundo (item 6.4).

## Verificação

Revisão visual nos dois temas e nos três fundos; teste de contraste a partir dos tokens.
