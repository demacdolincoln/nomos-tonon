## Marco e tarefa

M10 — ViewState e estado separado (item 2.2)

## O que mudou

- Criado `src/state/viewStore.ts` com tipo `ViewState` (`lineBreaksAfter`, `scoreBackground`)
- Criado `src/state/selectionStore.ts` com `SelectionItem` e `SelectionState`
- Criado `src/state/preferencesStore.ts` com `Preferences` (tema, fundo, afinação, capo)
- Criado `src/state/useStore.ts` — hook React que lê/grava no IndexedDB (substitui `localStorage`)
- Criado `src/state/index.ts` — barrel export dos stores
- `src/ui/score/ScoreView.tsx` — `scoreBackground` migrado de `localStorage` → `useStore`
- `src/ui/score/useSavedProject.ts` — "salvar projeto" migrado de `localStorage` → `useStore`
- `src/ui/shell/ThemeSelect.tsx` — tema migrado de `localStorage` → `useStore`
- `src/services/render/scoreRenderer.ts` — corrigido: Shift+clique em nota/batida seleciona apenas o compasso (não elemento individual)
- `ViewState`, seleção, tema, fundo e afinação persistidos em IndexedDB (ADR-015), separados de `Score`
- `ViewState` nunca é exportado (fica interno ao aplicativo)

## Critérios de aceite

- [x] `ViewState` criado com `lineBreaksAfter` e `scoreBackground`
- [x] Seleção, tema, fundo e afinação movidos para stores em `src/state/`
- [x] `localStorage` removido de estado visual
- [x] Página recarregada mantém o `ViewState` e preferências (IndexedDB)
- [x] Invariantes válidas após cada operação
- [x] `npm run check` passa (typecheck, lint, 82 testes)

## Checklist

- [x] Testes escritos antes do código (núcleo)
- [x] Núcleo sem React, DOM, rede ou IndexedDB
- [x] Afinação como parâmetro
- [x] Sem dependência nova (ou ADR anexado)
- [x] Cores e fontes só por tokens
- [x] Cor não é a única informação
- [x] Estado de visualização fora de `Score` e exportação
- [x] Documentação atualizada (`docs/status.md`)
- [x] `docs/status.md` atualizado

## Decisões e pendências novas

- Nenhuma decisão nova (segue ADR-015 para IndexedDB nativo)

## Como verificar manualmente

1. Abrir http://localhost:5173/ e confirmar que a partitura renderiza com cores corretas
2. Trocar o fundo da partitura (claro/papel/escuro) e recarregar a página — a escolha persiste
3. Trocar o tema geral (sistema/claro/escuro) e recarregar — a escolha persiste
4. Selecionar compassos com Shift+clique — apenas compassos são selecionados, não elementos individuais
5. Verificar que `localStorage` não é mais usado para estado visual (buscar por `localStorage` no `src/`)