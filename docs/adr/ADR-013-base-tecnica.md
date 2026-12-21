# ADR-013: Base técnica

Status: proposta
Data: 2026-12-21

## Contexto
O M0 precisa de dependências, e toda dependência nova exige ADR.

## Opções
1. React + Vite + Vitest + ESLint: já citados na documentação.
2. Outro framework ou ferramentas: exigiria rever a arquitetura.

## Decisão
React, TypeScript (strict), Vite, Vitest, ESLint com typescript-eslint. Versões exatas no `package.json`.
TypeScript fica em 6.0, porque o typescript-eslint ainda não aceita o 7.

## Consequências
A pureza do núcleo é verificada pelo lint. jsdom e Testing Library ficam para o ADR-012 (M5).

## Verificação
`npm run check` e `npm run build`.
