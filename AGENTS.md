# AGENTS.md — Ponto de entrada

Este é o documento de regras de maior prioridade para agentes de IA neste repositório.

## Projeto

Ferramenta pessoal web/PWA para estudo e rascunho de música para violão clássico:

- **Teoria:** escalas, modos, campos harmônicos, círculos, acordes e braço.
- **Composição:** pauta e tablatura com duas vozes, importação MIDI/GP/MusicXML e exportação MusicXML.
- **Dados:** navegador, IndexedDB; sem backend, contas ou sincronização.
- **MuseScore:** fonte final da partitura.

## Entrada obrigatória

Em toda sessão, leia nesta ordem:

1. `AGENTS.md`
2. `docs/status.md`
3. `docs/roadmap.md`
4. Somente os documentos listados no contexto da tarefa

Se precisar de outro documento, peça-o. Não presuma conteúdo não registrado.

## Regras

1. Uma tarefa por vez, dentro do marco ativo.
2. Teste antes do código em `src/core/`.
3. `src/core/` é TypeScript puro: sem React, DOM, rede ou IndexedDB.
4. Não altere o modelo sem atualizar `docs/domain-model.md`; decisão estrutural exige ADR.
5. Afinação e capo são parâmetros. Nunca assumir `E A D G B E`.
6. Nova dependência exige ADR antes da implementação.
7. Mudanças pequenas: um PR por tarefa.
8. Decisão musical, visual ou de produto é pendência em `docs/roadmap.md`; não escolha silenciosamente.
9. Interface deve seguir `docs/ui-spec.md` e `docs/design-system.md`.
10. Cores e fontes do app vêm de `src/ui/styles/tokens.css`.
11. Cor nunca é a única informação.
12. Símbolos musicais da pauta usam Bravura/alphaTab; cifras e rótulos usam Iosevka.
13. Estado de visualização fica fora de `Score` e da exportação.
14. Atalhos vêm de `shortcuts.ts`.

## Convenções

- TypeScript strict; não usar `any` explícito.
- Código em inglês; documentação e interface em português.
- PPQ 480; BPM em tempo; alturas em número MIDI; C4 = 60; classes de altura de 0 a 11.
- CSS Modules + variáveis CSS.
- Erros de importação tipados.
- Fixtures são amostras somente leitura.

## Proibido

- Backend, autenticação ou chamadas externas durante o uso.
- Fontes, scripts ou imagens carregados de rede no build.
- `localStorage` para dados de partitura.
- Reescrever o motor de renderização; usar alphaTab.
- Gerar `.mscz`.
- Alterar fixtures para fazer testes passarem.
- Exportar quebras de linha ou estado de visualização.

## Definição de pronto

- Critérios da tarefa e do marco atendidos.
- `npm run check` passa.
- Testes escritos antes da implementação.
- Documentação afetada e `docs/status.md` atualizados.
- Nenhuma decisão ambígua implementada silenciosamente.
- Nenhuma mudança fora do escopo.
