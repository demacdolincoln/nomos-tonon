# ADR-010: Estado de visualização separado do modelo

Status: aceita (implementação pendente)
Data: 2026-12-24

## Contexto

Complementa o ADR-003. Quebras de linha, fundo da partitura, seleção e prévias não podem entrar em `Score` nem na exportação, mas precisam de lugar definido.

## Opções

1. `ViewState` persistido junto ao projeto + seleção/prévias em stores efêmeros + preferências globais.
2. Guardar estado visual em campos opcionais de `Score` ou em `localStorage` por componente.

## Decisão

Opção 1:

- `Score`: dados persistidos e exportáveis.
- `ViewState` (persistido com o projeto, nunca exportado): `lineBreaksAfter: number[]` e `scoreBackground: "light" | "paper" | "dark" | null` (nulo segue o padrão do tema).
- Seleção e prévias: estado efêmero em `selectionStore`.
- Preferências globais: tema, esquema de cores, modo atual e opções do braço.

## Consequências

Hoje `src/state/` está vazio e o fundo/tema vivem em `localStorage` e `useState` — solução provisória registrada em `docs/status.md`. A migração é o item 2.2 do roadmap. O backup exportará projeto + `ViewState` + preferências em um único JSON (item 13.3).

## Verificação

Testes de que exportação/importação de `Score` ignoram `ViewState` e que preferências/fundo persistem após recarregar quando implementado.
