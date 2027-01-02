# Status

**Fase ativa:** Fase 4 — M12 (sugestões de composição) (`docs/roadmap.md`)
**Última atualização:** 2027-01-01

## Feito

- **Item 10.3 — acordes do compasso e próximos acordes (2027-01-02):** `analyzeMeasure` passou a devolver `suggestions` (até 3 acordes ordenados com cifra, numeral, família, pontuação, cobertura e razão) e a usar o intervalo do compasso para clipar notas sustentadas. Na coluna esquerda, a análise usa o intervalo dos compassos selecionados e inclui notas que os intersectam; o melhor acorde (inclusive tétrade ou empréstimo modal) alimenta `nextChordSuggestions`. Abaixo do círculo aparecem as listas ordenadas “Acordes do compasso” (cifra, grau/família, pontuação) e “Próximos acordes” (cifra, razão, pontuação, função T/S/D ou `—`); dicas e legenda do círculo também mostram pontuação e função. Testes novos em `tests/core/composition.test.ts` e `tests/ui/composerSuggestions.test.tsx`. `npm run check` passa (61 arquivos, 361 testes).
- **Item 10.2 — detecção de tom e modo como sugestão (2027-01-01):** `detectedKeySuggestions` em `src/core/theory/composition.ts` usa `detectKeys` sobre as notas da faixa ativa (com edições e as duas vozes) e devolve o tom detectado primeiro (`tom detectado`), depois relativo e vizinhos; sem notas ou duração zero mantém o tom atual e os vizinhos (`keySuggestions`). A coluna esquerda (`ComposerLeftColumn`) consome essa lista; a detecção nunca altera `Score` nem o `keyHint` declarado (que segue mostrado na dica e na armadura até o usuário clicar num chip, aplicação desfazível). Testes novos em `tests/core/composition.test.ts` (detecção maior/menor, sem notas, sem mutação) e `tests/ui/composerKeyDetection.test.tsx` (chips detectados, separação do tom declarado, clique aplicando, menor natural, fallback sem notas). `npm run check` passa (60 arquivos, 356 testes).
- **Item 3.7 — funções de análise e sugestão no núcleo (2027-01-01):** criado `src/core/theory/suggestions.ts` (puro, sem dependências novas) com `detectKeys` (perfis de Krumhansl-Kessler, 24 tonalidades jônio/eólio, Pearson e desempate por tônica/modo; variância zero → 0; sem notas → lista vazia), `chordSuggestions` (7 tríades + 7 tétrades diatônicas + 3 empréstimos deduplicados, peso pela sobreposição com o compasso, `cobertura − 0,5 × fora`, descarta cobertura zero, top N com família/numeral/score/razão) e `nextChordSuggestions` (tabela de transições com scores 1,0/0,7/0,5, três empréstimos a 0,3, função T/S/D ou nula, raiz não diatônica por interseção de tons, acorde atual excluído). `analyzeMeasure` passou a usar a pontuação ponderada por duração (intervalo de compasso opcional) e `composition.ts` reexporta `nextChordSuggestions` e tipos para a UI atual. Testes primeiro em `tests/core/suggestions.test.ts` (25 casos, incluindo ambiguidade da escala natural de Lá com Dó maior, registrada no ADR-011 e em `theory.md` §9) e `tests/core/composition.test.ts` ajustado. Ajustes de revisão: grau numérico fora de inteiro `0..6` em `nextChordSuggestions` devolve lista vazia (sem fallback para o grau I), `limit` documentado/testado (0/negativo/fracionário/não finito), sufixo de tétrade sem fallback ambíguo (tabela + notação sistemática por intervalos). `npm run check` passa (59 arquivos, 349 testes).
- **Item 10.1 — ADR-011 detalhada e aceita (2027-01-01):** ADR-011 (`docs/adr/ADR-011-deteccao-tom.md`) detalhada e aceita: perfis de Krumhansl-Kessler e desempate da detecção (24 tonalidades, só jônio/eólio, nunca sobrescreve `keyHint`), candidatos e pontuação de acordes por compasso (7 tríades + 7 tétrades diatônicas + 3 empréstimos, `cobertura − 0,5 × fora`, top 3, razão), tabela/scores/razões/função de próximos acordes com tratamento de raiz não diatônica, dificuldade confirmada (span, saltos, trocas; 1,5/0,5/0,5; 4,5 e 7) e nota fora da escala; vetores de teste listados. `docs/theory.md` §9, `docs/roadmap.md`, índice de ADRs e este status atualizados. A pendência do detalhamento do bloco de acompanhamento da voz 2 ao efetivar acorde ficou registrada para o item 10.4 (figura, vozes e conflito com notas existentes). `npm run check` passa (58 arquivos, 324 testes).
- **Fechamento das Fases 2 e 3 (2027-01-01):** PR #52 (item 2.2) mergeado; todos os itens
  de código das Fases 2 e 3 estão concluídos e os critérios de aceite foram marcados no
  `docs/roadmap.md`, incluindo o checklist manual da seção 5 do `ui-spec.md` e a revisão
  visual nos dois temas/três fundos, aceitos pelo usuário em 2027-01-01. Próxima fase ativa:
  Fase 4 (M12 — sugestões de composição).
- **Item 2.2 — `ViewState` e estado separado (2027-01-01):** `viewStore` passou a normalizar
  e persistir o fundo da partitura (`normalizeViewState`, `loadViewState`, `updateViewState`),
  com o `ScoreView` lendo e gravando só o fundo; o `useStore` genérico foi removido.
  `selectionStore` deixou de duplicar `SelectionItem` e virou o hook efêmero `useSelection`
  (seleção de compassos, Shift, elementos e trechos), consumido pelo `Composer`; a seleção
  continua em memória, fora do `Score` e da exportação. As quebras de linha seguem no
  projeto (`Project.lineBreaksAfter`); preferências e histórico ficam em seus módulos.
  Testes novos em `tests/core/viewState.test.ts` e `tests/ui/selectionStore.test.tsx`;
  `scoreViewTheme` cobre a gravação do fundo no `ViewState`. `npm run check` passa
  (58 arquivos, 324 testes). Documentação corrigida (`architecture.md`, `domain-model.md`,
  ADR-010).
- **Item 7.7 — rótulos de seção completos (2027-01-01):** `SectionLabel` passou a editar o
  trecho dos compassos selecionados (mínimo–máximo), por `R` ou pelo novo botão de rótulo da
  faixa de seleção (ícone sem caixa, inativo sem seleção; texto vazio remove; entra no
  histórico). Clicar no colchete do rótulo seleciona seus compassos; com Shift inclui todos
  os rótulos de mesmo texto. Os colchetes sobrepostos ficam em no máximo dois níveis. O
  cartão da partitura ganhou o interruptor `faixa de estrutura`, que mostra a peça inteira em
  blocos proporcionais ao número de compassos (`structureBlocks` em
  `src/services/render/structure.ts`, testado em `tests/core/structure.test.ts`). Os rótulos
  ganharam uma camada própria acima do alphaTab para receber o clique; a seleção e as demais
  marcações de sobreposição continuam sob o host do alphaTab, sem cobrir notas e pautas.
  Testes em `tests/ui/composerLabels.test.tsx` e `tests/ui/scoreViewStructure.test.tsx`.
  Verificado no Chromium: rótulo de trecho 1–3 criado pelo botão, estrutura proporcional
  (blocos 3 e 5 compassos), clique no rótulo selecionando 1, 2 e 3, troca de tema e os três
  fundos sem erros novos (só o 404 conhecido de `favicon.ico`). `npm run check` passa
  (56 arquivos, 317 testes).
- **Item 7.8 — quebra de linha na faixa de seleção (2027-01-01):** a faixa de seleção passou a
  ficar visível no modo de seleção, com as ações de oitava e a nova ação de quebra de linha
  desabilitadas sem seleção. O botão de quebra de linha (ícone sem caixa, `aria-pressed`)
  alterna a quebra após o único compasso selecionado, fica inativo com vários compassos e
  reflete o estado da quebra no projeto e na partitura; `Ctrl+Enter` continua com o mesmo
  efeito. Quebras seguem fora do `Score` e da exportação. Testes em
  `tests/ui/composerSelectionBar.test.tsx`; `npm run check` passa (53 arquivos, 307 testes).
- **Item 7.10 — modo grego preservado no tom (2026-12-31):** `Score.keyHint` ganhou o campo
  opcional `mode` (ADR-016, `docs/domain-model.md`). “Levar tom, modo e escala para a
  composição” (`App.tsx`) e a troca de tom/modo no Composer usam `keyHintFromKey`, gravando
  `{ fifths, minor, mode }`; `keyFromHint` e `scaleFromKeyHint` (em
  `src/core/theory/harmony.ts`) recuperam a tônica e o modo grego, inclusive para modos
  diferentes de jônio/eólio (Ré dórico permanece Ré dórico, não vira Lá eólio). O `keyHint`
  faz parte de `Score` e persiste no projeto salvo; projetos/arquivos antigos sem `mode`
  continuam lidos como jônio/eólio por `minor`. Corrigida também a tônica de `keyHint` menor
  com bemóis em `keyHintToTonic` (ex.: uma bemol menor = Ré). Testes em
  `tests/core/harmony.test.ts` e `tests/ui/composerKeyMode.test.tsx` (troca para Ré dórico,
  recarga via `toProject`/`fromProject`, `keyHint` antigo). Verificado no Chromium levando Ré
  dórico da Teoria para a Composição e recarregando o projeto salvo.
- **Modos de seleção e edição + correções de seleção (2026-12-31):** a Composição passou a ter
  `modo: seleção · edição` (seleção padrão). No modo de seleção, o clique escolhe compassos,
  `Shift+clique` alterna compassos e as ações são globais para os selecionados — subir/descer
  oitava (`Ctrl+↑`/`Ctrl+↓` e botões da faixa de seleção) transpõe todas as notas dos compassos
  selecionados, adaptando as posições manuais. No modo de edição, clicar numa nota escolhe aquela
  nota individualmente (altura, corda/casa, figura/duração, apagar) e clicar na pauta ou na linha
  de uma corda da tablatura inicia a entrada (campo de casa sobre a corda, `Enter`/`Esc`), sem
  selecionar o compasso inteiro — corrigido o bug de clique na corda. A seleção nativa de texto
  do navegador ao selecionar vários compassos foi contida com `user-select: none` na
  `.scoreStage`/`.scoreHost` e `preventDefault` em `pointerdown`, `mousedown` e `selectstart` no
  host do alphaTab. Decisão do clique por modo extraída em `src/services/render/pointer.ts`
  (`pointerIntent`), ids de notas por compasso em `notesInMeasures` (`src/core/model/edits.ts`);
  testes em `tests/core/pointer.test.ts`, `tests/core/edits.test.ts`,
  `tests/ui/composerModes.test.tsx` e `tests/ui/composerEntry.test.tsx`. Verificado no Chromium:
  seleção de dois compassos sem seleção nativa, oitava global, troca para edição, clique na
  corda abrindo o campo `Casa na corda 4` com foco, `Enter` criando a nota e sem erros de página
  (só o 404 conhecido de `favicon.ico`). `npm run check` passa (51 arquivos, 301 testes).
  Entrega de 7.6/7.5 e dívida 14.4 (entrada pela pauta e pela tablatura, voz/figura, `addNote`
  só marca posição manual com corda e casa) segue no mesmo PR (#48).
- **Decisão P10 registrada na documentação (2026-12-30):** troca de afinação/capo preserva
  alturas; posição manual adapta a casa na mesma corda, senão a sugestão escolhe corda/casa;
  nota inalcançável fica na partitura fora da tablatura (anel + cor na cabeça, aviso, silêncio
  no playback, exportada no MusicXML para o MuseScore lidar); oitava global recalcula contra o
  braço real; “manter casas” sai de cena; “voltar às sugestões” é ação explícita do usuário
  sobre a tablatura, com desfazer. Atualizados `domain-model.md`, `architecture.md`,
  `fingering.md`, `ui-spec.md`, `design-system.md` e `roadmap.md` (5.3, P10, 7.6/7.10/7.14
  corrigidos para o estado real).
- **5.3/P10 — troca de afinação/capo/oitava, voltar às sugestões e nota fora da tablatura
  (2026-12-30):** `retuneEdits` libera a posição manual que não cabe na mesma corda para a
  sugestão escolher pelo contexto (testes em `tests/core/retune.test.ts`); `keepManualFrets`
  removido de `src/core/fingering/edits.ts` e dos testes; o aviso de troca informa que a
  posição voltou à sugestão; botão “Voltar às sugestões” na barra da Composição limpa todas as
  posições manuais com aviso e desfazer (`tests/ui/composerTuning.test.tsx`). A nota sem
  posição continua na pauta com cabeça em `warn` e anel na sobreposição
  (`src/services/render/outOfTab.ts`, `scoreRenderer.ts`, `ScoreView.tsx`), fica fora da
  tablatura, recebe aviso textual (global e na coluna da nota) e tem o registro excluído do
  MIDI gerado pelo alphaTab (e do anel de nota ativa). O MusicXML mantém a nota na pauta e
  exporta a tablatura sem `<technical>` quando falta corda ou casa
  (`tests/core/musicxml.test.ts`, `tests/core/outOfTab.test.ts`). Verificação visual no
  Chromium (projeto salvo com 3 notas fora da tablatura): anéis e cor de alerta na pauta,
  aviso de 3 notas, ausência na tablatura e sons não conferidos por escuta.
- **6.4 — Tema × fundo × cores do alphaTab (2026-12-30):** `ScoreView` passou a resolver o
  tema efetivo pelo `data-theme` da raiz, com `prefers-color-scheme` como fallback, e a
  observar mudanças desse atributo (`MutationObserver`) e do sistema. O fundo padrão segue o
  tema (claro no claro, papel no escuro); o fundo manual continua prevalecendo. As cores do
  alphaTab são reaplicadas ao trocar o tema ou o fundo, não só ao trocar o fundo. Helpers
  puros em `src/services/render/theme.ts` (`resolveTheme`, `defaultScoreBackground`,
  `resolveScoreBackground`) com testes em `tests/core/theme.test.ts`; teste de interface em
  `tests/ui/scoreViewTheme.test.tsx`. Verificação no navegador: tema sistema (escuro do
  sistema → papel), claro (→ claro) e escuro (→ papel) sem fundo manual; com fundo manual
  “escuro”, trocar o tema altera a página e mantém o fundo escuro no cartão; os três fundos
  (claro, papel, escuro) aplicam os tokens corretos e preservam a partitura.
- **11.2 — verificação das fontes Iosevka (2026-12-30):** build de produção servido sob
  `/nomos-tonon/` e aberto no Chromium; os dois woff2 locais retornam 200, `document.fonts`
  carrega Iosevka 400 e 500 e a interface computa `Iosevka` como fonte, sem requisição de
  fonte externa. Fase 1 concluída.
- **Verificação atual (2026-12-30):** `npm run check` passa (46 arquivos, 276 testes; `tsc`,
  ESLint e Vitest) no branch `feat/11.2-verificacao-fontes-iosevka`.
- **Regularização documental:** documentos originais completos restaurados em `docs/`
  (`design-system.md`, `implementation-plan.md`, `templates.md`, `theory.md`, `ui-spec.md`,
  `vibecoding.md`) e `AGENTS.md`; `README.md` atualizado; vista `acordes` do círculo
  oficializada em `ui-spec.md` (teoria e composição); decisões P1–P9 e de processo registradas
  no novo roadmap hierárquico.
- **ADRs:** índice com 001–015; 013 (base técnica) e 014 (leitor MIDI) aceitos; criados 002
  (leitura GP), 005 (CSS Modules), 006 (fontes e licenças), 007 (tema e tokens), 010 (estado de
  visualização), 011 (detecção de tom) e 012 (testes de interface); 008 atualizado com a
  decisão de migrar a interação para o alphaTab e aposentar a tablatura própria; 015 com a
  confirmação de IndexedDB nativo e backup em um JSON (projeto + `ViewState` + preferências);
  008 fechado com a migração da interação e do áudio da Composição para o alphaTab e a
  aposentadoria da tablatura própria.
- **Verificação anterior (2026-12-29):** `npm run check` passava (38 arquivos, 184 testes).
  Branch `m11/persistencia`, sincronizado com a `main` após o merge do PR #40
  (9.2), fechou o item 2.8: `toProject`/`fromProject` (`src/ui/score/savedProject.ts`) fazem o
  mapeamento explícito de edições, notas adicionadas/removidas, faixa, afinação/capo e
  `lineBreaksAfter`; o hook `useSavedProject` só restaura o projeto se "salvar no navegador"
  estiver ligado e só fica pronto após carregar preferências e projeto. Testes em
  `tests/ui/savedProject.test.tsx`; verificação no navegador (Chromium, MIDI sintético): com
  salvar ligado, nota adicionada, fundo escuro e interruptor permanecem após recarregar (XML
  exportado contém a nota adicionada); com salvar desligado a cópia antiga não é restaurada
  (teste de unidade).
- **Item 9.2 — BPM contínuo ao vivo (Fase 3 / M11):** controle deslizante de andamento
  (20–300 BPM) na barra de controles da Composição, ao lado dos presets de velocidade
  50/75/100%. O BPM efetivo é calculado a partir do tempo da peça (`score.tempos[0].bpm`) e
  convertido em fator de velocidade do alphaTab (`setSpeed`), aplicado ao vivo durante a
  reprodução; os presets equivalem a 50/75/100% do BPM da peça e ficam sem seleção quando o
  valor é contínuo. Helpers puros `clampPlaybackBpm`, `playbackSpeedForBpm` e
  `bpmForPlaybackSpeed` em `src/services/render/playback.ts`, com testes em
  `tests/core/render.test.ts`; testes de interface em `tests/ui/composerBpm.test.tsx`.
  `OptionGroup` passou a aceitar valor nulo (nenhuma opção ativa). Com a voz 1/2/ambas e o
  esmaecimento da voz inativa do item 7.13, o critério do item 9.2 fica completo. Verificado
  no navegador (Chromium, MIDI sintético): slider parte de 120 BPM (100%), vai a 240 BPM
  enquanto toca, os presets ficam sem seleção e a reprodução continua.
- **Item 7.10 — Nova composição (Fase 2 / M10):** nova composição em branco sem diálogo com
  padrões 4/4, 8 compassos e 90 BPM (`src/core/model/blank.ts` com teste); “levar tom, modo e
  escala para a composição” cria já com `keyHint` (armadura) e `minor` do tom/modo da Teoria
  (`App.tsx`, `TheoryMode.tsx`, `Composer.tsx`). Corrigido loop infinito de renderização no
  `ScoreView` (`renderVersion` não dispara mais `colors()`).
- **Item 7.6 — Entrada de notas (Fase 2 / M10):** clique na pauta/tablatura escolhe corda e casa
  (já existente); adicionar nota no compasso selecionado (`+ nota`), apagar nota, subir/descer
  oitava (`Ctrl+↑`/`Ctrl+↓`) e alternar duração da nota selecionada; função pura `addNote`,
  `removeNote`, `editNote`, `shiftOctave` em `src/core/model/edits.ts` coberta por teste.
- **Item 7.9 — Desfazer/refazer (Fase 2 / M10):** `Ctrl+Z` / `Ctrl+Shift+Z` e botões ↶/↷ na barra
  de mídia; registro de atalhos em `src/ui/shared/shortcuts.ts`. Correção: o histórico era
  zerado a cada edição (efeito que dependia de uma flag já desligada), então desfazer nunca
  funcionou. Agora o histórico é puro (`src/state/history.ts`, testes em
  `tests/core/history.test.ts`) e um arquivo de fora o reinicia por identidade. Afinação,
  oitava global, faixa, rótulos e baixos passam pelo histórico; quebras de linha continuam fora
  (ADR-010). Teste permanente de ligação em `tests/ui/composerHistory.test.tsx` (item 12.3).
- **Item 2.1 / Fase 2 — Invariantes na edição:** o validador existia só em `tests/helpers` e nada o chamava
  na edição. Agora `validateScore` (`src/core/model/validate.ts`) cobre faixa MIDI, duração e início inteiros,
  voz, ids únicos, compassos, nota dentro da partitura, nota idêntica e corda/casa coerentes com
  afinação e capo. `addNote`, `editNote` e `shiftOctave` recusam entrada inválida (devolvem o
  mesmo array) e o `Composer` (`applyNotes`) só grava a edição que não introduz violação nova, com
  aviso (`role="alert"`). Antes, `Ctrl+↑` repetido chegava à altura 132 e “+ nota” duas vezes empilhava
  notas iguais; mudar a oitava de uma nota deixava corda/casa velhas (agora a posição manual
  acompanha na mesma corda, se couber). Testes: `tests/core/validate.test.ts`,
  `tests/core/editInvariants.test.ts` (sequências aleatórias com semente), `tests/core/edits.test.ts`,
  `tests/core/fingeringEdits.test.ts` e `tests/ui/composerInvariants.test.tsx`. Achado fora do
  escopo: “+ nota” não recebe posição (ver dívidas do roadmap, 14.4).
- **Itens 12.2 e 12.3 — Testes de interface:** ADR-012 aceito. `jsdom` 31.0.1,
  `@testing-library/react` 16.3.3 e `@testing-library/dom` 10.4.2 em `devDependencies` (versões
  exatas). Primeiro arquivo: `tests/ui/composerHistory.test.tsx`, com o `ScoreView` simulado.
  O teste pegou um defeito do item 7.9: inserir uma quebra de linha reiniciava o histórico
  (`toggleLineBreak` trocava o arquivo com `onLoad` direto, e o histórico o tomava por arquivo
  de fora). Corrigido com `replacePresent` (`src/state/history.ts`): a quebra muda o arquivo
  sem virar passo do histórico.
- **Item 5.3 — Troca de afinação/oitava (Fase 1):** o `change()` do `Composer.tsx` descartava
  em silêncio a posição manual que não cabia, usava a oitava antiga e só olhava a trilha ativa
  (e, antes do painel de afinação, tinha o índice de corda deslocado em um); `reconcileEdits`
  tinha testes, mas ninguém o chamava. Agora `retuneEdits` (`src/core/fingering/retune.ts`,
  testes em `tests/core/retune.test.ts`) preserva as alturas: mantém a posição que ainda soa a
  nota, ajusta a casa na mesma corda quando afinação, capo ou oitava a deslocam e libera para a
  sugestão o que não cabe, com um aviso (`role="status"`) com a quantidade, válido só para o
  arquivo que o gerou. Teste de interface em `tests/ui/composerTuning.test.tsx`. P10 decidida
  em 2026-12-30 (ver roadmap §14.2): a troca, “voltar às sugestões” e a nota fora da
  tablatura (marcação, silêncio no playback e MusicXML) foram concluídas em 2026-12-30.
- **Item 7.7 — Rótulos de seção (Fase 2 / M10):** exportação como marcas de ensaio
  (`<rehearsal>`) no MusicXML (P1) em `src/core/formats/musicxml.ts`, com teste; edição com
  tecla `R` (abre campo de texto no compasso selecionado; Enter salva, Esc cancela) em
  `src/ui/score/Composer.tsx`; atalho registrado em `src/ui/shared/shortcuts.ts`.
  Duplicidade corrigida: a marca de ensaio do MusicXML era desenhada duas vezes, pelo alphaTab
  (marcador nativo, maior e acima da pauta) e pela sobreposição (texto pequeno atrás da pauta).
  Fica o nativo; a sobreposição desenha só o colchete, com cor derivada do texto.
  `configureNotation` (`src/services/render/notation.ts`) mantém `NotationElement.EffectMarker`
  visível; o MusicXML exportado não muda. Testes em `tests/core/notation.test.ts`.
  Conferido no navegador em 2027-01-01 (dois temas, três fundos), junto com o restante de 7.7.
- **Item 2.3 — Cifras/anotações (`Annotation`) (Fase 2 / M10):** tipo `Annotation` (`measure`, `tick`, `text`)
  adicionado a `Score` em `src/core/model/score.ts`; exportação no MusicXML como
  `<direction><words>` acima da pauta em `src/core/formats/musicxml.ts`; coberto por teste em
  `tests/core/annotation.test.ts`.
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
- **M9/M10 (migração para alphaTab):** pauta e tablatura reais (ADR-008) a partir do MusicXML
  exportado, com três fundos (claro, papel, escuro); tablatura ASCII e `Rhythm.tsx` removidos.
  Seleção de compassos e de elementos individuais (clique num compasso; `Shift+clique`
  alterna nota, pausa/batida ou compasso, cada um com destaque próprio; `Esc` limpa) ligada ao
  painel de baixos; clique em nota da pauta/tablatura escolhe a corda (picker, ↑/↓ e
  “voltar à sugestão”); cores das duas vozes (roxo e verde) vêm dos tokens por fundo da
  partitura e são aplicadas aos glifos das vozes no alphaTab; reprodução pelo motor do alphaTab
  (soundfont embutido no build):
  tocar/pausar/retomar, andamento 50/75/100%, trecho selecionado (inclusive não contíguo, com
  salto nas lacunas) ou peça inteira, rolagem automática e destaque próprio de reprodução
  (compasso em execução em âmbar e anel nas notas ativas na pauta e na tablatura, sem linha
  vertical de progresso). O player Web Audio e `services/audio/selection.ts` ficam só no modo
  Teoria.
- **M10:** correção manual de corda/casa por nota, projeto salvo no navegador (interruptor
  desligado por padrão, IndexedDB nativo — ADR-015), escolha de faixa, adicionar/remover
  baixos (voz 2). Concluídos 2.2, 2.3, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10 e 7.14: estado de
  visualização/seleção/preferências separado do `Score`, `Annotation` no MusicXML, entrada
  pela pauta e pela tablatura, voz/figura, posição da nota nova, modos de seleção/edição,
  rótulos com faixa de estrutura, quebra de linha na faixa de seleção, modo grego persistido
  e cópia de UI do histórico. Teste de UI da ajuda fica em 12.3; 6.3 aguarda conferência
  visual em outros navegadores/telas.
- **Fontes (11.2):** só Iosevka 400/500 (subconjuntos woff2 + licença OFL) em `public/fonts`;
  `tokens.css` com a caixa correta e base do Pages aplicada pelo Vite; `@font-face` de Bravura
  removido (o alphaTab a carrega); `npm run build` sem avisos de fonte; teste em
  `tests/build/fonts.test.ts`. Verificação de 2026-12-30 no Chromium com o build servido sob
  `/nomos-tonon/` (caminho do GitHub Pages): os dois woff2 retornam 200,
  `document.fonts` carrega Iosevka 400 e 500 e a interface computa `Iosevka` como fonte, sem
  requisição de fonte externa. S2 offline (M13) segue pendente. Os subconjuntos não incluem
  `↵` (U+21B5); a quebra de linha usa ícone SVG.
- **Item 2.2 (ViewState e estado separado):** `ViewState` com `lineBreaksAfter` e
  `scoreBackground` criado em `src/state/`; seleção, tema, fundo e afinação movidos de
  `localStorage` para stores IndexedDB em `src/state/`; `localStorage` removido de estado
  visual; `npm run check` passa (19 arquivos, 82 testes).
- **Item 2.8 (Persistência):** banco IndexedDB único (`src/services/storage/db.ts`) que cria
  todos os stores (`projects`, `viewState`, `preferencesState`, `selectionState`) em um único
  `onupgradeneeded`, corrigindo o bug em que `services/storage` e `state/useStore` abriam o
  mesmo banco v1 e cada um criava só seu próprio store. `ViewState` e preferências são
  persistidos e restaurados coerentemente; `useSavedProject` e `ThemeSelect` preservam
  afinação, capo e tema do usuário em vez de sobrescrever com valores fixos. Fechamento:
  `toProject`/`fromProject` em `src/ui/score/savedProject.ts` restauram explicitamente edições,
  notas adicionadas/removidas, faixa, afinação/capo e quebras de linha, normalizando dados
  antigos e sem compartilhar arrays; `useSavedProject` carrega preferências antes do projeto e
  só restaura a cópia se `savingEnabled` estiver ligado. Coberto por
  `tests/ui/savedProject.test.tsx` (mapeamento, restauração, não-restauração com salvar
  desligado e gravação/apagamento).
- **Correções do item 2.8:** a conexão compartilhada do IndexedDB não é mais fechada a cada
  transação (o que causava `InvalidStateError: database connection is closing` e loop de
  erros), e é reaberta se o navegador a fechar; `ThemeSelect` não grava mais preferências
  dentro do efeito de tema (loop infinito) e persiste apenas o tema via
  `updatePreferences` (merge), preservando os demais campos; o interruptor "salvar no
  navegador" usa o campo explícito `Preferences.savingEnabled`, então pode ser desligado.
  Testes em `tests/core/db.test.ts` (mock com semântica real de `close`) e
  `tests/core/preferences.test.ts`. `npm run check` passa (28 arquivos, 121 testes).
- **Item 7.13 (Barra de mídia e faixa do braço):** barra de mídia centralizada acima da
  partitura com voltar ao início, tocar/pausar (`Espaço`) e `voz: 1 · 2 · ambas` (atalhos `1`/`2`).
  A escolha de voz limita o áudio regenerando o MIDI do alphaTab sem as notas da voz inativa
  (sem alterar o desenho) e esmaece a voz inativa na partitura com `--color-text-muted`; a
  sobreposição de reprodução ignora a voz inativa. Helper puro `voiceIsAudible` em
  `src/services/render/playback.ts`. Faixa do braço em largura total abaixo das três colunas
  (`ComposerFretboard.tsx`), usando `fretboardHighlight` em `src/core/fingering/fretboard.ts`:
  mostra a afinação atual, a região de casas realçada com numeração e marcadores das notas das
  medidas selecionadas (sem seleção, do compasso da nota escolhida), distinguindo voz por cor,
  número e contorno. Testes em `tests/core/fretboardHighlight.test.ts`, `tests/core/render.test.ts`
  e `tests/ui/composerMedia.test.tsx`.
- **Item 7.12 (Coluna direita da Composição):** terceira coluna em `Composer.tsx` (esmaecida
  sem seleção) com `ComposerRightColumn.tsx`: nota selecionada (nome com oitava, corda e casa;
  aviso "Fora da escala: o tom usa ..."), alternativas de digitação de nota em `ChordDiagram`
  de ponto único (`null` omite as demais cordas) e alternativas de forma do acorde do compasso,
  cada uma com efetivar/descartar (ícones, `Enter` e `Esc`); dificuldade do compasso (span,
  saltos de mão e trocas de corda, com nível Baixa/Média/Alta). Helpers puros novos:
  `noteScaleInfo`, `measureDifficulty` em `src/core/theory/composition.ts`;
  `chordShapeEdits` e `ChordShape` em `src/core/fingering/alternatives.ts`; `chordShapes`
  aceita capo. Testes em `tests/core/composition.test.ts`, `tests/core/alternatives.test.ts` e
  `tests/core/positions.test.ts`. O desfazer/refazer usa o histórico puro da `main`
  (`src/state/history.ts`, item 7.9). Alternativas de acorde completo (seleção de várias notas
  de um acorde) permanecem em 10.5.
- **Item 7.11 (Coluna esquerda da Composição):** nova coluna esquerda com Visão geral
  (compassos, fórmula, andamento e `Afinação: <nome> · capo N` clicável), Tom (chips com tom atual,
  relativo e vizinhos, dica com armadura/mini pauta e caráter, campo editável com modos gregos),
  Círculo pequeno com as vistas `quintas · tonal · acordes`, ícone de próximos acordes e os cinco
  estados por prioridade (progressão > acorde do campo > próximos acordes > compasso(s)
  selecionado(s) > tom), Escala em arcos, Campo harmônico com dica de `ChordDiagram`, Dominantes e
  empréstimo, e Progressões com ícone de tocar e visualização no círculo. Helpers puros em
  `src/core/theory/composition.ts` (`keySuggestions`, `analyzeMeasure`, `nextChordSuggestions`) e
  `src/core/theory/progressions.ts` (`PROGRESSIONS`, `resolveProgression`), com testes em
  `tests/core/composition.test.ts`. No estado de compasso selecionado, os nós do círculo
  permanecem visíveis e as notas do compasso são sobrepostas (vistas `quintas`, `tonal` e
  `acordes`; corrigido em 2026-12-28 e coberto por `tests/ui/composerCircle.test.tsx`). Trocar
  o tom/modo atualiza `Score.keyHint` de forma desfazível e mantém a coluna sincronizada com a
  seleção de compassos e com o painel de afinação. A detecção
  completa de tom (10.2) e a prévia/efetivar/descartar sugestões (10.4) permanecem na Fase 4; por
  isso o primeiro chip é o tom atual/declarado e a dica de acorde mostra o diagrama sem os ícones
  de ação. `npm run check` passa (30 arquivos, 140 testes).
- **Item 5.4 (Painel de afinação e capo):** criado helper `src/core/tuning.ts` (predefinições
  Padrão, Drop D e DADGAD, `resolveTuning`, `clampCapo`, `midiToNoteName`), com testes em
  `tests/core/tuning.test.ts`. Novo `TuningPanel` (modal) aberto pelo botão
  `Afinação: <nome> · capo N` na Composição: predefinições, nota de cada corda (trocar uma
  corda passa para personalizada), nome da personalizada e capo. Afinação, cordas e capo
  persistem no projeto salvo e em `preferencesState` (`tuningStrings` incluído); posições
  manuais são recalculadas ao trocar afinação/capo, preservando as alturas. Afinação/capo
  aplicados à sugestão de digitação, alternativas, alternar corda e exportação MusicXML.
  `npm run check` passa (29 arquivos, 130 testes).

## Dívidas e desvios registrados

- **Item 10.2 (UX futura):** os chips de tom usam `aria-pressed` para o tom atual/declarado; o chip detectado só é distinguido pela dica (`tom detectado`). Registrar como melhoria futura a marca visual não dependente de cor e o estado acessível próprio da sugestão detectada (ver `docs/roadmap.md` §14.1).
- As cores do alphaTab seguem o tema efetivo (manual ou sistema) e o fundo da partitura
  (item 6.4); o tema manual só é observado via atributo `data-theme` na raiz, sem store
  reativo próprio. A sobreposição na pauta cobre seleção (compasso, batida/pausa e nota),
  destaque de reprodução (compasso em execução e anel nas notas ativas), nota escolhida,
  rótulos (item 6.3), quebras de linha (item 6.3), notas fora da escala (item 6.3) e notas
  fora da tablatura (anel em `warn`; item 5.3/P10).
- Reprodução de seleção não contígua usa um único `playbackRange` do alphaTab (do primeiro ao
  último compasso) e salta as lacunas ajustando `tickPosition` em `playerPositionChanged`;
  funciona, mas depende desse comportamento do alphaTab.
- A reprodução por voz e o silêncio das notas fora da tablatura usam o modelo do alphaTab:
  durante a geração do MIDI, as notas da voz inativa e as notas fora da tablatura são
  temporariamente escondidas e restauradas em seguida (não há API de mute por nota/voz). O
  desenho não muda; a confirmação auditiva das duas vozes separadas e do silêncio das notas
  fora da tablatura fica para a avaliação do usuário.
- Sem `/dev/gallery`, sem teste de contraste dos tokens, sem fixtures em `tests/fixtures`
  (itens 11.5, 11.6, 2.9); os testes de interface começaram com o ADR-012.
- PWA/offline, backup e interface de celular completos ainda ausentes (itens 13.1–13.4).

1. Após o merge do item `10.3`, implementar prévia/efetivar/descartar sugestões na
   Composição (`10.4`), depois alternativas de acorde (`10.5`), áudio de progressão no
   modo Teoria (`4.5`) e prévias com notas fantasmas (`9.3`).

## Decisões recentes

- Estudo e rascunho continuam o objetivo; adaptação de peças existentes mantém a mesma
  prioridade, com foco em autoria ao fechar M9/M10 (decisões 9b e 2a).
- Interação e áudio da Composição migraram para o alphaTab; tablatura própria aposentada (ADR-008).
- Vista `acordes` do círculo mantida e oficializada na `ui-spec` (decisão 4a).
- IndexedDB nativo (ADR-015), um projeto + backup JSON (decisão 5a).
- P1–P10 fechadas; ver tabela em `docs/roadmap.md` §14.2. P10: troca de afinação/capo
  preserva alturas, adapta a mesma corda e recorre à sugestão; nota inalcançável fica fora da
  tablatura (anel + cor, silêncio, MusicXML); “manter casas” sai; “voltar às sugestões” é ação
  explícita na tablatura.
- Item 7.10 (nova composição em branco 4/4, 8 compassos, 90 BPM; “levar tom, modo e escala para a composição”) implementado no `m10/nova-composicao`.
- ADR-011 aceita em 2027-01-01 (item 10.1): detecção por Krumhansl-Kessler (24 tonalidades, só jônio/eólio), acordes por compasso por cobertura ponderada por duração, próximos acordes por tabela pontuada e dificuldade mantida; bloco da voz 2 ao efetivar acorde fica para 10.4.

## Verificações manuais

| Data | Item | Resultado |
|---|---|---|
| 2026-12-22 | MuseScore 4 (usuário) | Figuras, tempos e alturas corretos; instrumento corrigido para violão clássico |
| 2026-12-23 | alphaTab: fonte e três fundos (Chromium) | OK, nos dois arquivos de amostra do usuário |
| 2026-12-25 | alphaTab: seleção, clique em nota, reprodução, pausa/retomada e andamento (Chromium) | OK em MIDI sintético de 4 compassos/2 vozes: seleção 1,3 pula o compasso 2; clique acha a nota (corda/casa); Esc limpa; 50% toca; sem erros no console |
| 2026-12-25 | alphaTab: seleção de elementos individuais e cores de voz (Chromium) | OK: `Shift+clique` alterna nota/pausa/compasso com retângulos próprios; seleção de compasso cobre só a linha do compasso (não a pauta inteira); cor de seleção visível (sem opacidade fraca); linha "baixo"/BassPanel removida |
| 2026-12-25 | alphaTab: destaque de seleção e reprodução nos três fundos (Chromium) | OK: seleção em azul mais forte; reprodução em âmbar no compasso em execução (só na linha da pauta, borda superior mais espessa) e anel nas notas ativas da pauta/tablatura; sem linha vertical; pausa limpa o destaque e retomada o repõe; rolagem automática mantida; sem cursor/highlight nativos do alphaTab |
| 2026-12-26 | PR #28 — sobreposição (seleção, quebras de linha) em `npm run dev` com StrictMode, MIDI com armadura (sem aviso de `key`) | OK: seleção de compassos visível na pauta nos três fundos (claro/papel/escuro) e nos dois temas (claro/escuro); `Ctrl+Enter` com um compasso selecionado quebra a linha após ele e persiste ao recarregar; sem aviso de `key` no console |
| 2026-12-27 | Item 7.12 — coluna direita (Chromium, MIDI sintético com C4 E4 G4 C♯5) | OK: coluna esmaecida sem seleção; nota selecionada mostra C 4 · 3ª corda, casa 5 e C♯ 5 · 1ª corda, casa 9 com aviso "o tom usa C"; alternativas de nota e formas de acorde com efetivar/descartar por ícone, Enter e Esc; aplicação altera a tablatura e atualiza a dificuldade; desfazer/refazer restaura; sem erros no console (ignorado favicon 404); claro/escuro e viewport estreito |
| 2026-12-28 | Item 7.13 — barra de mídia, voz e faixa do braço (Chromium, MIDI sintético de 2 vozes) | OK: voltar ao início/tocar/voz 1·2·ambas; voz 1 esmaece a voz 2 na partitura; faixa mostra casas 7–8 e marcadores das notas do compasso selecionado; sem erros no console (favicon 404 ignorado) |
| 2026-12-28 | Item 2.8 — persistência de projeto e ViewState (Chromium, MIDI sintético de 2 vozes) | OK: com salvar no navegador ligado, projeto restaurado após recarregar com nota adicionada (confirmada no MusicXML exportado), fundo escuro e interruptor ligado; sem erros novos no console (favicon 404 ignorado) |
| 2026-12-28 | Item 9.2 — BPM contínuo ao vivo (Chromium, MIDI sintético de 2 vozes) | OK: slider de 120 a 240 BPM durante a reprodução; presets 50/75/100% desmarcados com valor contínuo; reprodução continua sem reiniciar; sem erros novos no console (favicon 404 ignorado) |
| 2026-12-28 | PR #34 — círculo com compasso selecionado (Chromium + jsdom) | OK: os nós do círculo permanecem visíveis e as notas do compasso são sobrepostas nas vistas `quintas`, `tonal` e `acordes`; coberto por `tests/ui/composerCircle.test.tsx` |
| 2027-01-01 | Fechamento das Fases 2 e 3 — checklist manual (seção 5 do `ui-spec`) e revisão visual | Aceito pelo usuário: itens das Fases 2 e 3 considerados fechados, inclusive verificação manual |
| — | MuseScore Mobile | não realizada |
| — | PWA em modo avião | não realizada |
| — | Escuta em celular | não realizada |
| — | Outros navegadores (Firefox/Safari) | não realizada |

## Decisões estruturais em aberto

- ADRs 002, 006 e 012 estão em `proposta` (detalhamento/verificação pendentes; ver
  `docs/adr/README.md`). ADR-011 aceita em 2027-01-01. Nenhuma decisão de produto está aberta.
