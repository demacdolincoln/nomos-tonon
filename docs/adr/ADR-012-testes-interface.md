# ADR-012: Bibliotecas de teste de interface

Status: proposta
Data: 2026-12-24

## Contexto

A especificação de testes pede testes de componente para seleção, troca de tônica, atalhos e estados do círculo, sem asserção de pixel. Hoje não há biblioteca de DOM de teste nem testes em `tests/ui/`.

## Opções

1. `jsdom` + Testing Library (`@testing-library/react`, `@testing-library/dom`).
2. Só testes de navegador (Playwright).

## Decisão (a confirmar na implementação)

Opção 1, conforme `docs/testing.md` e `docs/vibecoding.md`. Adicionar as dependências somente quando a tarefa de testes de interface começar, com versões fixadas no `package.json`.

## Consequências

- Testes de lógica de interação ficam em `tests/ui/`.
- Testes de contraste leem `tokens.css` (item 11.6).
- Revisão visual (temas, fundos, som, fluidez) continua humana, pela galeria e checklist.

## Verificação

`npm run check` rodando os testes de UI junto com o núcleo; nenhum teste de pixel.
