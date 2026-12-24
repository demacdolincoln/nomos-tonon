# Status

**Fase ativa:** Fase 1 — Regularização documental e correções de regra (`docs/roadmap.md`)
**Última atualização:** 2026-12-24

## Feito

- **Regularização documental:** documentos originais completos restaurados em `docs/`
  (`design-system.md`, `implementation-plan.md`, `templates.md`, `theory.md`, `ui-spec.md`,
  `vibecoding.md`) e `AGENTS.md`; `README.md` atualizado; vista `acordes` do círculo
  oficializada em `ui-spec.md` (teoria e composição); decisões P1–P9 e de processo registradas
  no novo roadmap hierárquico.
- **ADRs:** índice com 001–015; 013 (base técnica) e 014 (leitor MIDI) aceitos; criados 002
  (leitura GP), 005 (CSS Modules), 006 (fontes e licenças), 007 (tema e tokens), 010 (estado de
  visualização), 011 (detecção de tom) e 012 (testes de interface); 008 atualizado com a
  decisão de migrar a interação para o alphaTab e aposentar a tablatura própria; 015 com a
  confirmação de IndexedDB nativo e backup em um JSON (projeto + `ViewState` + preferências).
- **M0:** projeto React + TypeScript strict + Vite, `npm run check` e lint de pureza do núcleo;
  workflow GitHub Pages.
- **M1:** modelo de domínio e leitor de MIDI próprio (ADR-014), formatos 0/1, separação de vozes
  e estimativa de duração; sem quantização ainda (P8 decidida: 1/16 = 120 ticks).
- **M3:** digitação sugerida (Viterbi, `docs/fingering.md`), oitava automática e custo para
  reusar corda que ainda soa.
- **M4:** exportação MusicXML (pauta 8vb + tablatura, até duas vozes, ligaduras, violão
  clássico). Conferido pelo usuário no MuseScore 4: figuras, tempos e alturas corretos.
- **Teoria (M6/M7, em grande parte):** sete modos, armadura, escala em arcos, comparação de
  modos, círculo com três vistas (quintas, tonal, acordes), campo harmônico com funções,
  dominantes secundários e empréstimo modal, formas adaptadas à afinação, sistemas do braço
  (todas, CAGED aproximado, 3NPS, pentatônica), posições, visão de celular, seletor de tema e
  áudio da escala e do acorde (ADR-009).
- **M9 (primeira fatia):** pauta e tablatura reais via alphaTab (ADR-008, só leitura) a partir
  do MusicXML exportado; três fundos (claro, papel, escuro); verificado no Chromium.
- **M10 (parcial):** correção manual de corda/casa por nota, projeto salvo no navegador
  (interruptor desligado por padrão, IndexedDB nativo — ADR-015), ritmo desenhado na tablatura
  própria (figuras, barras, pausas, ligaduras), andamento 50/75/100%, seleção de vários
  compassos (Shift+clique), escolha de faixa, adicionar/remover baixos (voz 2).
- **Fontes:** 18 variantes woff2 da Iosevka adicionadas em `public/fonts` no commit `8962ae4`
  (24/12), porém ainda não carregam no build (ver dívidas).

## Dívidas e desvios registrados

- `src/state/` está vazio; seleção, tema, fundo e edição vivem em `useState`/`localStorage`.
  `ViewState` e `Annotation` ainda não existem no código (itens 2.2 e 2.3).
- Trocar afinação ou oitava em `Composer.tsx` (`change()`) zera `edits`, descartando posições
  manuais em silêncio; viola o invariante de afinação (item 5.3).
- `tokens.css` aponta para `/fonts/Iosevka-Regular.woff2` e `/fonts/Iosevka-Medium.woff2`
  (caixa divergente dos arquivos `iosevka-*.woff2` e caminho absoluto incompatível com o base
  do GitHub Pages) e mantém um `@font-face` de Bravura para arquivo inexistente (item 11.2).
- O alphaTab não reflete a seleção e não tem camada de sobreposição; o tema manual não atualiza
  as cores/fundo do alphaTab (itens 6.2–6.4). A tablatura própria em SVG é dívida temporária;
  a decisão é migrar a interação para o alphaTab e aposentá-la (item 6.7, ADR-008).
- Sem `/dev/gallery`, sem teste de contraste dos tokens, sem testes de interface (`tests/ui`
  vazio), sem fixtures em `tests/fixtures` (itens 11.5, 11.6, 12.3, 2.9).
- PWA/offline, backup e interface de celular completos ainda ausentes (itens 13.1–13.4).
- `npm run check` não foi reexecutado nesta regularização (ambiente sem Node/npm) — item 1.4.

## Próximo passo exato

1. Em ambiente com Node/npm, rodar `npm run check` e registrar o resultado (item 1.4).
2. Corrigir o invariante de afinação/oitava (item 5.3), com teste antes: preservar alturas;
   manter posições manuais válidas; recalcular incompatíveis pelo custo com aviso e desfazer;
   manter as operações explícitas “manter casas” e “voltar às sugestões”.
3. Corrigir cores/fundo do alphaTab conforme tema e escolha manual (item 6.4) e as fontes
   Iosevka do build (item 11.2).
4. Com a Fase 1 fechada, iniciar a Fase 2 (fechar M9/M10 com foco em autoria): `ViewState`
   (2.2), destaque de seleção no alphaTab (6.2), sobreposição (6.3), nova composição (7.10),
   entrada de notas (7.6), rótulos (7.7), quebras de linha (7.8), desfazer/refazer (7.9) e
   atalhos/ajuda (7.14); depois migrar a interação e aposentar a tablatura própria (6.7).

## Decisões recentes

- Estudo e rascunho continuam o objetivo; adaptação de peças existentes mantém a mesma
  prioridade, com foco em autoria ao fechar M9/M10 (decisões 9b e 2a).
- Interação migra para o alphaTab; tablatura própria é dívida temporária (decisão 3a).
- Vista `acordes` do círculo mantida e oficializada na `ui-spec` (decisão 4a).
- IndexedDB nativo (ADR-015), um projeto + backup JSON (decisão 5a).
- P1–P9 fechadas; ver tabela em `docs/roadmap.md` §14.2.

## Verificações manuais

| Data | Item | Resultado |
|---|---|---|
| 2026-12-22 | MuseScore 4 (usuário) | Figuras, tempos e alturas corretos; instrumento corrigido para violão clássico |
| 2026-12-23 | alphaTab: fonte e três fundos (Chromium) | OK, nos dois arquivos de amostra do usuário |
| — | MuseScore Mobile | não realizada |
| — | PWA em modo avião | não realizada |
| — | Escuta em celular | não realizada |
| — | Outros navegadores (Firefox/Safari) | não realizada |

## Decisões estruturais em aberto

- ADRs 002, 006, 011 e 012 estão em `proposta` (detalhamento/verificação pendentes; ver
  `docs/adr/README.md`). Nenhuma decisão de produto está aberta.
