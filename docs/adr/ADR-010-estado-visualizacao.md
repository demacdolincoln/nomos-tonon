# ADR-010: Estado de visualização separado do modelo

Status: aceita (implementada no item 2.2)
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

## Implementação (itens 2.2 e 2.8)

- `ViewState` (`src/state/viewStore.ts`) guarda o fundo manual da partitura em IndexedDB
  (`viewState`/`atual`), normalizado por `normalizeViewState`.
- As quebras de linha são estado de visualização **do projeto**: ficam em
  `Project.lineBreaksAfter` (`src/services/storage/projects.ts`), restauradas por
  `toProject`/`fromProject` e nunca exportadas no MusicXML (a decisão de guardá-las junto ao
  projeto veio do item 2.8; continua fora de `Score`).
- `selectionStore` (`src/state/selectionStore.ts`) mantém a seleção em memória via
  `useSelection`, usando o `SelectionItem` canônico de `services/render/selection`; não é
  persistida nem exportada.
- Preferências globais (`preferencesStore`) guardam tema, afinação/capo e o interruptor
  "salvar no navegador" em IndexedDB, igualmente fora de `Score`.
- O backup exportará projeto + `ViewState` + preferências em um único JSON (item 13.3).

## Verificação

`tests/core/viewState.test.ts` (normalização do `ViewState`), `tests/core/preferences.test.ts`,
`tests/core/db.test.ts`, `tests/ui/selectionStore.test.tsx`,
`tests/ui/scoreViewTheme.test.tsx` (fundo grava o `ViewState` fora do `Score`) e
`tests/ui/savedProject.test.tsx` (quebras de linha no projeto).
