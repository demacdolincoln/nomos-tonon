# ADR-012: Bibliotecas de teste de interface

Status: aceito
Data: 2026-12-24
Aceito em: 2026-12-28

## Contexto

A especificação de testes pede testes de componente para seleção, troca de tônica, atalhos e estados do círculo, sem asserção de pixel. Hoje não há biblioteca de DOM de teste nem testes em `tests/ui/`.

## Opções

1. `jsdom` + Testing Library (`@testing-library/react`, `@testing-library/dom`).
2. Só testes de navegador (Playwright).

## Decisão

Opção 1, conforme `docs/testing.md` e `docs/vibecoding.md`. Dependências de desenvolvimento, com versões exatas no `package.json` (todas MIT):

| Pacote | Versão |
|---|---|
| `jsdom` | 31.0.1 (uma versão estável de novembro, em vez das de dezembro) |
| `@testing-library/react` | 16.3.3 |
| `@testing-library/dom` | 10.4.2 |

Cada arquivo de UI declara o ambiente com `// @vitest-environment jsdom`; os testes de `tests/core` seguem em Node, sem DOM. O alphaTab não roda no jsdom: testes do `Composer` trocam o `ScoreView` por um simulado (`vi.mock`) que só dispara a seleção de compassos.

## Consequências

- Testes de lógica de interação ficam em `tests/ui/`.
- Testes de contraste leem `tokens.css` (item 11.6).
- Revisão visual (temas, fundos, som, fluidez) continua humana, pela galeria e checklist.

## Verificação

`npm run check` rodando os testes de UI junto com o núcleo; nenhum teste de pixel.
