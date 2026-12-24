# ADR-005: Estilos com variáveis CSS e CSS Modules

Status: aceita
Data: 2026-12-24

## Contexto

A interface precisa de temas claro/escuro e três fundos de partitura sem introduzir framework de CSS.

## Opções

1. Variáveis CSS em `tokens.css` + CSS Modules por componente.
2. Framework de CSS (Tailwind, CSS-in-JS etc.).

## Decisão

Opção 1. Valores oficiais em `src/ui/styles/tokens.css`; componentes usam CSS Modules e nunca hexadecimais ou `font-family` soltos. Exceção única: o gerador de cores de grau (`ui/shared/degreeColors.ts`).

## Consequências

Tema e fundo são contextos que redefinem os mesmos nomes de variáveis (`data-theme`, `data-score-bg`). A regra é verificável por lint/revisão.

## Verificação

Estilos atuais do app seguem o padrão; revisão visual nos dois temas e nos três fundos.
