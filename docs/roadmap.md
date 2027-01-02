# Roadmap (numeração hierárquica)

Substitui o esquema `M0`–`M13`. A numeração `N.N` é estável para referência em tarefas, commits, ADRs e pendências (ex.: `7.6`, `11.2`). Os marcos antigos permanecem apenas como correspondência no apêndice.

Legenda: **Feito** · **Parcial** · **Pendente** · **Decisão** (fechada e registrada; implementação pode estar pendente). A documentação original (`AGENTS.md`, `docs/ui-spec.md`, `docs/design-system.md`, `docs/theory.md`, `docs/implementation-plan.md`, `docs/templates.md`, `docs/vibecoding.md`) é a fonte da verdade; desvios reais ficam registrados em ADR/`docs/status.md`.

## Regras de trabalho

1. Uma tarefa por vez; uma tarefa cabe em um PR pequeno.
2. Um marco/fase só fecha quando **todos** os critérios de aceite passarem, os testes existirem e a documentação afetada (incluindo `docs/status.md`) estiver atualizada.
3. Não iniciar a fase seguinte com pendências de aceite da fase anterior sem registro explícito em `docs/status.md`.
4. Teste antes do código em `src/core/`; nada em `src/core/` importa React, DOM, rede ou IndexedDB.
5. Decisão musical, visual ou de produto não escolhida em silêncio: registrar em `docs/roadmap.md` (seção 14) e perguntar.
6. Cada spike (S1–S4) termina em ADR. S1 (alphaTab, ADR-008), S3 (áudio, ADR-009) e S4 (MuseScore 4) estão fechados; **S2 (fontes offline)** continua pendente.

---

## Fases e portões de aceite

### Fase 1 — Regularização documental e correções de regra

Itens: `1.1`–`1.5`, `5.3`, `6.4`, `11.2`.

Aceite:
- [x] Documentos originais completos restaurados em `docs/`; nenhuma versão resumida divergente.
- [x] ADRs 001–015 indexados; propostas pendentes identificadas; desvios reais registrados.
- [x] `npm run check` passa no estado atual (item 1.4).
- [x] Troca de afinação/capo/oitava preserva alturas, adapta posição manual na mesma corda e recorre à sugestão quando não cabe; nota sem posição possível fica fora da tablatura, sinalizada com anel + cor, sem soar no playback e exportada no MusicXML; “voltar às sugestões” é ação explícita sobre a tablatura, com desfazer (item 5.3, P10).
- [x] Cores e fundo do alphaTab seguem tema e escolha manual (item 6.4).
- [x] Fontes Iosevka 400/500 carregam no build e no caminho do GitHub Pages; `@font-face` morto de Bravura removido (item 11.2).

### Fase 2 — Fechar M9/M10 com foco em autoria — **Concluída (2027-01-01)**

Itens: `2.2`, `2.3`, `6.2`, `6.3`, `6.7`, `7.4`, `7.6`–`7.10`, `7.14`.

Aceite:
- [x] Nova composição em branco com padrões (4/4, 8 compassos, 90 BPM), e “levar tom, modo e escala para a composição”.
- [x] Entrada de notas pela pauta alphaTab e pela tablatura; vozes 1 e 2; editar altura/duração; apagar.
- [x] Seleção de um ou vários compassos visível na pauta e na tablatura; Shift+clique soma; Esc limpa.
- [x] Rótulos de seção e quebras de linha funcionando; rótulos saem no MusicXML como marcas de ensaio (P1); quebras de linha nunca saem.
- [x] Desfazer/refazer para todas as edições; `ViewState`, seleção e preferências separados de `Score` (2.2).
- [x] Recarregar a página mantém o projeto e o `ViewState`; invariantes válidas após cada operação.
- [x] Tablatura própria aposentada após a migração (6.7); alvo `Esc`, `Enter`, `1/2`, setas, `Ctrl+Enter`, `R` e `Ctrl+Z` no registro de atalhos.
- [x] `npm run check`, testes de UI e revisão visual nos dois temas/três fundos.

### Fase 3 — Fechar M11 (painéis, reprodução e afinação) — **Concluída (2027-01-01)**

Itens: `2.8`, `5.4`, `7.11`–`7.13`, `9.2`.

Aceite:
- [x] Checklist manual da seção 5 do `ui-spec.md` (aceito pelo usuário em 2027-01-01).
- [x] Coluna esquerda (visão geral, tons com dicas, círculo com os cinco estados, escala, campo harmônico, progressões) e direita (nota, alternativas, acorde do compasso, dificuldade).
- [x] Barra de mídia: voltar ao início, tocar/pausar, seleção ou tudo, voz 1/2/ambas com a outra esmaecida.
- [x] Velocidade de reprodução ajustável ao vivo e cursor sincronizado na pauta/tablatura com rolagem automática.
- [x] Painel de afinação/capo (Padrão, Drop D, DADGAD, personalizada) e braço sincronizado.
- [x] Projeto + `ViewState` + preferências persistidos em IndexedDB (um projeto; backup fica na Fase 6).

### Fase 4 — M12 (sugestões de composição)

Itens: `3.7`, `10.1`–`10.5`, `4.5`, `9.3`.

Aceite:
- [x] ADR-011 detalhado e aceito antes do código; detecção de tom/modo é sugestão, nunca sobrescreve a armadura declarada.
- [ ] Acordes por compasso e próximos acordes com pontuação/razão; prévia tocada com notas fantasmas.
- [ ] `Enter` efetiva e `Esc` descarta; efetivar acorde grava cifra (`Annotation`) + bloco de acompanhamento na voz 2 do tempo 1 ao fim do compasso, sem sobrescrever notas existentes, desfazível (P2).
- [ ] Cifras e rótulos aparecem no MusicXML; descartar não altera o modelo.
- [ ] Alternativas de digitação de nota e de acorde com `ChordDiagram`; progressão tocável no modo Teoria.
- [ ] Checklist manual e revisão auditiva registrados.

### Fase 5 — Completar teoria, afinação e importações

Itens: `2.5`–`2.7`, `3.4`–`3.6`, `4.8`, `5.5`–`5.6`, `7.2`, `8.2`–`8.3`.

Aceite:
- [ ] MIDI quantizado por padrão em 1/16 (120 ticks).
- [ ] GP3/GP4/GP5 importados com afinação/capo por trilha e avisos; MusicXML importado; erros tipados.
- [ ] CAGED pelas cinco formas reais (P4); grafia enarmônica completa aceitando dobrados (P5); capô aplicado ao braço e às formas no modo Teoria (P9).
- [ ] Custo de notas repetidas definido e aprovado antes do código (P7).
- [ ] Exportação com cifras e rótulos validada no MuseScore Mobile; P6 analisada quando o arquivo estiver disponível, sem virar critério de aceite.

### Fase 6 — M13 (PWA, backup, acabamento e qualidade)

Itens: `2.9`, `11.3`–`11.8`, `12.2`–`12.6`, `13.1`–`13.6`.

Aceite:
- [ ] Manifest, service worker e cache offline funcionando em modo avião; S2 (fontes no PWA instalado) verificado.
- [ ] Backup exporta/importa um único JSON com projeto + `ViewState` + preferências.
- [ ] Galeria `/dev/gallery` completa; teste de contraste dos tokens; testes de UI com jsdom/Testing Library; fixtures e testes de propriedade.
- [ ] Interface de celular com alvos de 44 px; revisão visual/auditiva registrada; documentação final consolidada.

---

## 1. Fundações, processo e documentação

- **1.1 Base técnica e CI** — **Feito.** React 19, TypeScript strict, Vite, Vitest, ESLint; `npm run check`; lint de pureza do núcleo; workflow GitHub Pages.
- **1.2 Fechar e indexar ADRs** — **Feito.** 013 e 014 aceitos; criados 002, 005, 006, 007, 010, 011 e 012; 008 e 015 atualizados; índice com 001–015.
- **1.3 Restaurar e sincronizar a documentação** — **Feito.** Documentos completos originais em `docs/` e `AGENTS.md`; `README.md` corrigido; desvios registrados em `status.md`; vista `acordes` oficializada em `ui-spec.md`.
- **1.4 Reexecutar `npm run check` no estado atual** — **Feito.** 2026-12-25: 18 arquivos, 79 testes; `tsc --noEmit`, ESLint e Vitest passam.
- **1.5 Procedimento de fechamento de fase** — **Feito.** Critérios de aceite explícitos por fase acima e regra de não avançar com pendência de aceite.

## 2. Modelo de domínio, formatos e persistência

- **2.1 `Score` e invariantes** — **Feito.** `Measure`, `Track`, `Tuning`, `Note`, `tempos`, `keyHint`, `sections`; PPQ 480; C4 = 60; `validateScore` (`src/core/model/validate.ts`) em código de produção, usado pelo `assertValidScore` dos testes e pela edição: `addNote`, `editNote` e `shiftOctave` recusam entrada inválida e o `Composer` só grava a edição que não introduz violação nova (recusa com aviso). Ao mudar a oitava de uma nota, a posição manual acompanha na mesma corda, se couber; apagar a nota remove a posição dela.
- **2.2 `ViewState` e estado separado** — **Feito.** `src/state/viewStore.ts` normaliza e persiste o fundo da partitura (`normalizeViewState`, `loadViewState`, `updateViewState`); `src/state/selectionStore.ts` concentra a seleção efêmera via `useSelection` com o `SelectionItem` canônico; `preferencesStore` guarda tema, afinação, capo e "salvar no navegador"; `history` guarda desfazer/refazer. As quebras de linha continuam como estado visual do projeto (`Project.lineBreaksAfter`, ADR-010/2.8). Nenhum store entra em `Score` nem na exportação. Coberto por `tests/core/viewState.test.ts`, `tests/core/preferences.test.ts`, `tests/ui/selectionStore.test.tsx`, `tests/ui/scoreViewTheme.test.tsx` e `tests/ui/savedProject.test.tsx`.
- **2.3 Cifras/anotações (`Annotation`)** — **Feito.** Tipo `Annotation` (`measure`, `tick`, `text`) adicionado a `Score`; exportação no MusicXML como `<direction><words>` acima da pauta; coberto por teste.
- **2.4 Importação MIDI** — **Feito.** Formatos 0/1, PPQ, tempos, compassos, armadura, até duas vozes heurísticas, avisos e `ImportError` tipado (ADR-014).
- **2.5 Quantização MIDI** — **Pendente.** Padrão 1/16 (120 ticks), decidido em P8.
- **2.6 Importação GP3–GP5** — **Pendente.** ADR-002; importar trilhas/notas/afinação/capo por trilha; avisos de efeitos ignorados; versão não suportada devolve `ImportError`. Incluir helper de afinações (Padrão, Drop D, DADGAD, personalizada).
- **2.7 Importação MusicXML** — **Pendente.** Conforme `docs/formats.md`.
- **2.8 Persistência** — **Feito.** IndexedDB nativo com um projeto e interruptor (ADR-015); `ViewState` (quebras de linha no projeto e fundo da partitura), preferências, edições manuais, notas adicionadas/removidas, faixa e afinação/capo são persistidos e restaurados coerentemente (`toProject`/`fromProject` em `src/ui/score/savedProject.ts`), com restauração condicionada ao interruptor "salvar no navegador". Testes em `tests/core/db.test.ts`, `tests/core/preferences.test.ts` e `tests/ui/savedProject.test.tsx`; verificação de recarga no navegador. O backup em um JSON fica em 13.3.
- **2.9 Fixtures e testes de propriedade** — **Pendente.** Colocar fixtures somente leitura em `tests/fixtures` (hoje só `.gitkeep`); propriedades dos importadores separadas de regressões por valor.

## 3. Teoria (núcleo)

- **3.1 Escalas, modos, grafia simplificada e armadura** — **Feito.** Sete modos, `noteName`, `keySignature`, `signatureSteps`; coberto por testes.
- **3.2 Acordes diatônicos, funções, dominantes e empréstimo modal** — **Feito.** Vetores principais em testes.
- **3.3 Círculo (quintas/tonal) e posições** — **Feito.** `fifthsIndex`, `majorAt`, `minorAt`, `chordPositions`, polígono tonal na UI.
- **3.4 Braço, pentatônica, 3NPS, CAGED e formas** — **Parcial.** Sistemas atuais implementados; CAGED aproximado deve passar às cinco formas reais (P4); faltam formas de sétima/aumentada completas; 3 notas por corda é o sistema 3NPS, numeração por altura a partir da corda grave (P3 encerrada).
- **3.5 Cobertura completa dos vetores de `theory.md`** — **Parcial.** Ampliar testes para todos os vetores e casos de borda.
- **3.6 Grafia enarmônica completa** — **Pendente.** Por tom, aceitando acidentes dobrados quando a grafia teórica exigir (P5).
- **3.7 Funções de análise/composição (`theory.md` §9)** — **Feito.** `src/core/theory/suggestions.ts`: `detectKeys` (Krumhansl-Kessler, 24 tonalidades, Pearson, desempate determinístico), `chordSuggestions` (tríades, tétrades e empréstimos; peso pela duração dentro do compasso; `cobertura − 0,5 × fora`; top N; razão) e `nextChordSuggestions` (tabela por grau com scores/razão/função, empréstimos a 0,3, raiz não diatônica por interseção de tons). `analyzeMeasure` passou a usar a pontuação ponderada e aceita o intervalo do compasso; `composition.ts` reexporta `nextChordSuggestions`/tipos. Testes em `tests/core/suggestions.test.ts` (25 casos) e `tests/core/composition.test.ts` atualizado (ADR-011). Grau numérico inválido em `nextChordSuggestions` devolve lista vazia; `limit` documentado/testado; sufixo de tétrade sem fallback ambíguo.

## 4. Modo Teoria (interface e áudio)

- **4.1 Tela, colunas, tom/modo e comparação** — **Feito.** Campo de texto, seletores, mini pauta, arcos, comparação de modos.
- **4.2 Círculo e campo harmônico** — **Feito.** Três vistas (quintas, tonal, acordes — oficializadas em `ui-spec.md`), seleção, funções, dominantes e empréstimo sempre visíveis.
- **4.3 Formas e braço** — **Feito.** Formas adaptadas, sistemas do braço, posições, exibição escala/tríade/fundamental, rótulo grau/nota, visão de celular, controles em uma linha.
- **4.4 Áudio de escala e acorde** — **Feito.** Botões, `Espaço`, Karplus-Strong; aprovado na escuta.
- **4.5 Áudio de progressão** — **Pendente.** Tocar progressão no modo Teoria.
- **4.6 Conformidade e dicas** — **Parcial.** Faltam dica explicativa dos arcos (`?`), atalhos `1`–`7`/`Esc`/setas, `MusicGlyph` na mini pauta e revisão visual formal nos dois temas.
- **4.7 Testes de interação** — **Pendente.** Seleção, troca de tônica e troca de afinação com jsdom/Testing Library (ADR-012).
- **4.8 Capô no modo Teoria** — **Pendente.** Aplicar ao braço e às formas (P9).

## 5. Afinação, capo e digitação sugerida

- **5.1 `Tuning` e capo como parâmetros** — **Feito.** Núcleo não assume afinação padrão (ADR-004).
- **5.2 Algoritmo Viterbi** — **Feito.** Candidatos, custos, corda ainda soando, posição manual fixa, oitava automática.
- **5.3 Troca de afinação/oitava com posições manuais** — **Feito.** `change()` usa `retuneEdits` (`src/core/fingering/retune.ts`) ao mudar afinação, capo ou oitava global. Preserva as alturas e, para cada posição manual, mantém a que ainda soa a nota, senão ajusta a casa na mesma corda (o capo e o Drop D deslocam as casas); se não cabe, a restrição manual é liberada e o algoritmo de sugestão escolhe a nova corda/casa pelo contexto (ou deixa a nota sem posição), com **aviso** da quantidade. Confere as notas de todas as trilhas, com os baixos acrescentados e sem a oitava global nos baixos. “Manter casas” (`keepManualFrets`) foi removido; “voltar às sugestões” é botão explícito sobre a tablatura que limpa `edits` com desfazer. A troca passa pelo histórico (7.9). Nota sem posição fica fora da tablatura: a pauta mantém a nota com cabeça em `warn` e anel (`src/services/render/outOfTab.ts`, `scoreRenderer.ts`, `ScoreView.tsx`), há aviso textual no painel e na coluna de nota, o MIDI do alphaTab é gerado sem essas notas e o MusicXML exporta a nota na pauta e sem `<technical>` na tablatura. Testes em `tests/core/retune.test.ts`, `tests/core/musicxml.test.ts`, `tests/core/outOfTab.test.ts` e `tests/ui/composerTuning.test.tsx`. Verificação visual no navegador com notas fora da tablatura: anel e cor na pauta, aviso e ausência na tablatura.
- **5.4 Painel de afinação e capo** — **Feito.** Predefinições (Padrão, Drop D, DADGAD), nota por corda, personalizada, capo e persistência (`src/core/tuning.ts`, `TuningPanel`); usa o helper de afinações.
- **5.5 Custo para notas repetidas (P7)** — **Pendente.** Sem preferência fixa entre corda aguda/grave: o custo decide; definir e aprovar a fórmula antes de codificar.
- **5.6 Revisão humana da digitação** — **Pendente.** Olhar a sugestão em 2–3 peças reais e registrar em `docs/status.md`.

## 6. Partitura e renderização (alphaTab)

- **6.1 Integração alphaTab** — **Feito.** ADR-008, plugin Vite, Bravura e soundfont offline no build; o alphaTab desenha pauta + tablatura a partir do MusicXML exportado e toca a peça pelo próprio sintetizador (`PlayerMode.EnabledSynthesizer`).
- **6.2 Destaque de seleção na pauta** — **Feito.** Compassos e elementos individuais (nota, batida/pausa e compasso) selecionados — inclusive não contíguos — destacados na pauta e na tablatura por sobreposição alinhada ao `boundsLookup` do alphaTab, com tokens próprios `selection-bg`/`selection-border` (azul mais forte que `accent-bg`); nota escolhida com contorno tracejado.
- **6.3 Camada de sobreposição** — **Feito.** Rótulos (colchete, cor derivada do texto), quebras de linha (ícone, nunca exportadas) e notas fora da escala (contorno tracejado + bequadro/acidente) alinhados à pauta alphaTab. A sobreposição é irmã do elemento do alphaTab (o `destroy()` dele apaga o conteúdo do elemento). Correção de 2026-12-26; conferência visual no navegador registrada em 2027-01-01.
- **6.4 Tema × fundo × cores do alphaTab** — **Feito.** `ScoreView` resolve o tema efetivo pela raiz (`data-theme`) com `prefers-color-scheme` como fallback e observa mudanças no atributo (`src/services/render/theme.ts`, com testes). O fundo padrão é claro no tema claro e papel no escuro; a escolha manual de fundo prevalece. Trocar o tema manual recalcula as cores do alphaTab e recarrega a paleta mesmo com fundo manual fixo. Cores de voz e de alerta seguem os tokens do cartão por fundo (`voice-1/2`, `warn`). Verificado no navegador nos temas sistema/claro/escuro e nos três fundos (claro, papel, escuro), inclusive com escolha manual persistindo ao trocar o tema.
- **6.5 Verificação ampliada** — **Pendente.** Firefox/Safari, celular, três fundos nos dois temas; registrar estratégia de teste.
- **6.6 Quiálteras e figuras** — **Pendente.** Hoje não tratadas (grade de fusa); decidir escopo.
- **6.7 Migrar interação para alphaTab e aposentar tablatura própria** — **Feito.** Tablatura ASCII e `Rhythm.tsx` removidos; seleção de compassos, clique em nota para corda/casa, painel de baixos e reprodução (play/pausar, andamento, trecho selecionado) passam pelo alphaTab. Recursos novos de autoria/sobreposição seguem em 6.3 e 7.6–7.9.

## 7. Composição: tablatura, edição e painéis

- **7.1 Abrir MIDI e visualizar** — **Feito.** Arquivo local, faixa, oitava, afinação, avisos, notas fora do alcance.
- **7.2 Edição manual de corda/casa** — **Feito (nota; acorde em 10.5).** Picker e ↑/↓ funcionam; alternativas de nota na coluna direita (7.12) com `Enter`/`Esc` e desfazer; alternativas de acorde completo permanecem em 10.5.
- **7.3 Tablatura própria com ritmo** — **Feito (aposentada).** Substituída pela tablatura do alphaTab; `Rhythm.tsx` removido (6.7). `core/model/rhythm.ts` continua no MusicXML.
- **7.4 Seleção de compassos** — **Feito.** No modo de seleção (padrão), clique seleciona um compasso (clicar de novo limpa) e `Shift+clique` alterna compassos na seleção; `Esc` limpa; destaque na pauta/tablatura e ligação com o painel de baixos e o braço. As ações sobre a seleção são globais para os compassos selecionados — subir/descer oitava (`Ctrl+↑`/`Ctrl+↓` e botões da faixa de seleção) transpõe todas as notas deles preservando/adaptando a posição manual. Rótulos e quebras estão em 7.7 e 7.8.
- **7.5 Vozes e baixos** — **Feito.** Separação de vozes na pauta (cores e hastes por voz), entrada de notas na voz 1/2 (`voz da nota` e teclas `1`/`2`), inclusão/remoção de baixos (voz 2), voz ativa de reprodução (`1 · 2 · ambas`, com a outra esmaecida) e destaque das notas ativas. A conferência de escuta por voz e da reprodução de seleção com duas vozes fica na verificação auditiva (9.4).
- **7.6 Entrada de notas** — **Feito.** Modo de edição (`modo: seleção · edição`): entrada pela pauta (altura pelo y, início pela grade de 1/16) ou pela tablatura (clique na linha da corda abre o campo de casa, `Enter` confirma, `Esc` cancela; grava posição manual) com voz 1/2 e figura da entrada (semibreve a semicolcheia); a nota sem posição deixa a sugestão escolher corda/casa. Clique numa nota existente a escolhe individualmente para editar altura em semitons, corda/casa, figura/duração e apagar; `Ctrl+↑`/`Ctrl+↓` muda a oitava. “+ nota” continua criando Dó central no início do compasso selecionado. A posição da nota nova foi corrigida (dívida 14.4 resolvida em `addNote`). Testes: `tests/core/entry.test.ts`, `tests/core/pointer.test.ts`, `tests/ui/composerEntry.test.tsx`, `tests/ui/composerModes.test.tsx`, `tests/ui/scoreViewEntry.test.tsx`.
- **7.15 Modos de seleção e edição** — **Feito.** `modo: seleção · edição` (seleção padrão): seleção escolhe compassos e as ações valem para o conjunto (oitava global); edição escolhe notas individuais (altura, corda/casa, figura/duração, apagar) e inicia a entrada pela pauta ou pela corda da tablatura. O clique na linha da corda em edição nunca seleciona o compasso inteiro (`pointerIntent` em `src/services/render/pointer.ts`); a seleção nativa de texto do navegador ao selecionar vários compassos foi contida com `user-select: none` e `preventDefault` em `pointerdown`/`mousedown`/`selectstart` no host do alphaTab. Testes: `tests/core/pointer.test.ts`, `tests/ui/composerModes.test.tsx`.
- **7.7 Rótulos de seção** — **Feito.** `SectionLabel` com trecho (`startMeasure`–`endMeasure`), editado por `R` ou pelo botão de rótulo da faixa de seleção (trecho dos compassos selecionados, desfazível; texto vazio remove) e exportado como marcas de ensaio (P1). O texto do rótulo é o marcador nativo do alphaTab e a sobreposição desenha só o colchete, com cor derivada do texto (`configureNotation`), empilhado em no máximo dois níveis. Clicar no rótulo seleciona seus compassos; com Shift inclui também os de mesmo nome. A faixa de estrutura opcional (`estrutura`, no cartão da partitura) mostra a peça inteira em blocos proporcionais (`structureBlocks` em `src/services/render/structure.ts`). Coberto por `tests/core/structure.test.ts`, `tests/ui/composerLabels.test.tsx` e `tests/ui/scoreViewStructure.test.tsx`; conferido no Chromium nos dois temas e nos três fundos da partitura.
- **7.8 Quebras de linha** — **Feito.** `Ctrl+Enter` e o botão de quebra de linha na faixa de seleção alternam a quebra após o único compasso selecionado; o botão fica inativo sem seleção ou com vários compassos e indica o estado com `aria-pressed`. A faixa de seleção permanece visível no modo de seleção, com as ações inativas sem seleção. Quebras ficam por projeto (`Project.lineBreaksAfter`), são aplicadas ao layout do alphaTab (`Track.lineBreaks`) com ícone de marcação e nunca são exportadas (teste). Coberto por `tests/ui/composerSelectionBar.test.tsx`.
- **7.9 Desfazer/refazer** — **Feito.** `Ctrl+Z`/`Ctrl+Shift+Z` e botões ↶ ↷ desfazem e refazem notas, apagar, oitava da nota, rótulos de seção, afinação, oitava global, troca de faixa e “desfazer todos os baixos”. Histórico em funções puras (`src/state/history.ts`); um arquivo de fora (novo, importado, aberto) o reinicia. Quebras de linha ficam fora do histórico (ADR-010): desfazer preserva as atuais.
- **7.10 Nova composição** — **Feito.** Nova composição em branco sem diálogo: padrões 4/4, 8 compassos, 90 BPM. “Levar tom, modo e escala para a composição” e a escolha de tom/modo na coluna esquerda gravam `keyHint { fifths, minor, mode }` (ADR-016), preservando modos gregos diferentes de jônio/eólio (ex.: Ré dórico); o modo escolhido persiste ao recarregar o projeto salvo, e `keyHint` antigo sem `mode` continua lido como jônio/eólio por `minor`. Helpers em `src/core/theory/harmony.ts` (`keyHintFromKey`, `keyFromHint`, `scaleFromKeyHint`), com testes em `tests/core/harmony.test.ts` e `tests/ui/composerKeyMode.test.tsx`.
- **7.11 Coluna esquerda da Composição** — **Feito.** Visão geral (com afinação/capo clicáveis), tom com chips de sugestões, dica (armadura e caráter) e campo editável de modos gregos, círculo com as três vistas e os cinco estados por prioridade (progressão, acorde, próximos acordes, compasso(s) selecionado(s), tom; no estado de compasso os nós do círculo permanecem e as notas são sobrepostas), escala em arcos, campo harmônico com dica de diagrama, dominantes/empréstimo e progressões com prévia sonora (`src/core/theory/composition.ts`, `src/core/theory/progressions.ts`, `ComposerLeftColumn.tsx`, `ComposerCircle.tsx`). Detecção de tom (10.2) e prévia/efetivar/descartar (10.4) ficam para a Fase 4; a dica de acorde mostra o diagrama sem ícones de ação.
- **7.12 Coluna direita da Composição** — **Feito.** Coluna esmaecida sem seleção e ativa com nota/compasso; nota selecionada com nome, corda, casa e aviso de nota fora da escala com a nota usada pelo tom; alternativas de digitação de nota e formas do acorde do compasso em `ChordDiagram` com efetivar/descartar (ícones, `Enter`, `Esc`, desfazível); dificuldade do compasso com span, saltos de mão, trocas de corda e nível (`noteScaleInfo`, `measureDifficulty`, `chordShapeEdits`). Alternativas de acorde completo (várias notas simultâneas) ficam em 10.5.
- **7.13 Barra de mídia e braço sincronizado** — **Feito.** Barra de mídia centralizada acima da partitura com voltar ao início, tocar/pausar (`Espaço`) e `voz: 1 · 2 · ambas` (`1`/`2`); a voz escolhida limita o áudio pelo MIDI do alphaTab e esmaece a outra na partitura; faixa do braço em largura total, sincronizada à seleção (ou à nota escolhida), com casas destacadas, numeração e posições das notas por voz. Inclui andamento 50/75/100%, faixa, oitava, afinação e exportar MusicXML já existentes.
- **7.14 Atalhos e ajuda** — **Feito.** Registro único em `src/ui/shared/shortcuts.ts` com todos os atalhos da `ui-spec` e tela de ajuda (`HelpDialog`) que lê o registro, aberta pelo botão na barra superior; coberto por `tests/core/shortcuts.test.ts`. A inclusão de teste de UI da ajuda fica em 12.3.

## 8. Exportação MusicXML

- **8.1 Exportação básica** — **Feito.** Pauta 8vb + tablatura, vozes, acordes, ligaduras, armadura, fórmula, andamento, violão clássico; sem quebras de linha; validado no MuseScore 4.
- **8.2 Cifras e rótulos** — **Pendente.** `Annotation` (2.3) e rótulos como marcas de ensaio (P1); não exportar estado de visualização.
- **8.3 Ajustes e validação** — **Parcial.** Escolhas P5/P6; mudanças de fórmula no meio do compasso só valem a partir do seguinte; validar no MuseScore Mobile. P6 (`song-of-storms.gp5`) será analisada quando o arquivo estiver disponível, sem critério de aceite.

## 9. Áudio da Composição e prévias

- **9.1 Reprodução da seleção/peça** — **Feito.** Compassos selecionados (inclusive não contíguos, com salto nas lacunas) ou a peça inteira tocados pelo motor do alphaTab (ADR-008), com pausa/retomada e andamento 50/75/100%; faixas de ticks cobertas por teste.
- **9.2 Reprodução por voz, velocidade ao vivo e cursor** — **Feito.** Destaque de reprodução próprio (compasso em execução em `playing-bg`/`playing-border` e anel nas notas ativas na pauta/tablatura, sem linha vertical; cursor nativo do alphaTab desligado) com rolagem automática, velocidade ao vivo (50/75/100% e **BPM contínuo de 20 a 300**, aplicado sem reiniciar a reprodução), pausa/retomada, voz 1/2/ambas e voz inativa esmaecida.
- **9.3 Prévias com notas fantasmas** — **Pendente.** Depende de 10.4.
- **9.4 Verificação auditiva** — **Parcial.** Escala/acorde aprovados; faltam progressões, seleção com duas vozes e escuta no celular.
- **9.5 Soundfont de violão** — **Futuro.** Opcional, com ADR.

## 10. Sugestões de composição (M12)

- **10.1 ADR-011 (detecção de tom e heurísticas)** — **Feito.** ADR-011 detalhada e aceita em 2027-01-01: perfis de Krumhansl-Kessler e desempate da detecção (24 tonalidades, só jônio/eólio), candidatos e pontuação de acordes por compasso (tríades, tétrades e empréstimos, cobertura − 0,5 × fora), tabela e scores de próximos acordes com função e razão, dificuldade confirmada e vetores de teste; `docs/theory.md` §9 atualizado.
- **10.2 Detecção de tom e modo como sugestão** — **Feito.** `detectedKeySuggestions` em `src/core/theory/composition.ts` usa `detectKeys` (jônio/eólio, ADR-011): com notas, o tom detectado vem primeiro (`tom detectado`), seguido do relativo e dos vizinhos; sem notas ou com duração zero, mantém o tom atual e os vizinhos. A coluna esquerda (`ComposerLeftColumn`) passou a usar a lista detectada sobre as notas da faixa ativa (com edições, duas vozes) sem alterar `Score`/`keyHint`; clicar num chip continua aplicando o tom de forma desfazível. Testes em `tests/core/composition.test.ts` e `tests/ui/composerKeyDetection.test.tsx`.
- **10.3 Acorde por compasso e próximos acordes** — **Feito.** `analyzeMeasure` expõe `suggestions` (até 3 acordes ordenados com cifra, numeral, família, pontuação, cobertura e razão) usando o intervalo do compasso para clipar notas sustentadas. A coluna esquerda usa o intervalo e as notas que intersectam os compassos selecionados, mostra a lista ordenada “Acordes do compasso” (cifra, grau/família, pontuação) e “Próximos acordes” (cifra, razão, pontuação, função T/S/D ou `—`); os próximos acordes partem da melhor sugestão (inclusive tétrade ou empréstimo modal) e o círculo exibe pontuação/função nas dicas e na legenda. Testes em `tests/core/composition.test.ts` e `tests/ui/composerSuggestions.test.tsx`.
- **10.4 Prévia, efetivar (`Enter`) e descartar (`Esc`)** — **Pendente.** Efetivar acorde grava cifra + bloco de acompanhamento na voz 2 do tempo 1 ao fim do compasso, sem sobrescrever notas existentes, desfazível (P2).
- **10.5 Alternativas de digitação de acorde** — **Pendente.** Alternativas de nota já existem em 7.12; faltam as de acorde completo (para um acorde selecionado), com `ChordDiagram`, ações de efetivar/descartar e atalhos associados.

## 11. Design system, shell e tema

- **11.1 Tokens, três contextos e contraste de graus** — **Feito.** `tokens.css`, claro/escuro/papel, viridis, CSS Modules, `degreeColors` testado.
- **11.2 Fontes Iosevka no build** — **Feito.** 2026-12-25: URLs com a caixa dos arquivos (`iosevka-regular.woff2`, `iosevka-medium.woff2`) e base do Pages aplicada pelo Vite; `@font-face` de Bravura removido; `public/fonts/` com só 400/500 + licença; licenças SIL OFL registradas no ADR-006; teste `tests/build/fonts.test.ts`. 2026-12-30: verificado no Chromium com o build servido sob `/nomos-tonon/` (caminho do GitHub Pages): os dois woff2 retornam 200, `document.fonts` carrega Iosevka 400 e 500 e a interface computa `Iosevka` como fonte, sem requisição de fonte externa. S2 offline (M13, itens 13.1/13.2) segue pendente. Os subconjuntos não têm `↵`; a quebra de linha usa ícone SVG.
- **11.3 Componentes compartilhados** — **Parcial.** Existem `OptionGroup`, `Switch`, `KeySignature`, `ChordDiagram` (inclusive nota única com `null` omitindo cordas), `degreeColors`; faltam `Tooltip`, `IconButton`, `Chip`, `MusicGlyph` e dicas em hover/toque; as ações de efetivar/descartar do diagrama são botões no painel de 7.12.
- **11.4 Shell e barra superior** — **Pendente.** Ajuda de atalhos, título contextual, ação “levar tom, modo e escala para a composição”, menu de tema + esquema de cores (hoje só seletor simples), ligação real entre modos.
- **11.5 Galeria `/dev/gallery`** — **Pendente.** Todos os componentes nos três fundos e dois temas.
- **11.6 Teste automático de contraste dos tokens** — **Pendente.** Ler `tokens.css` e verificar texto ≥ 4,5:1 e gráficos ≥ 3:1 nos três contextos (design system §8).
- **11.7 Celular** — **Parcial.** Existe visão compacta do braço e media query; faltam alvos de 44 px e desenho mobile das demais telas.
- **11.8 Revisão visual formal** — **Pendente.** Galeria e telas nos dois temas/três fundos; hoje só há registro da verificação do alphaTab.

## 12. Qualidade e testes

- **12.1 Testes de núcleo e serviços** — **Feito.** 18 arquivos em `tests/core` (79 testes): pureza, áudio simulado, MIDI sintético, MusicXML, teoria, digitação, ritmo, seleção de elementos, storage, localização de nota clicada, faixas de compasso selecionados e realce de reprodução (compasso e batidas ativas por tick).
- **12.2 ADR-012 + infraestrutura de testes de interface** — **Feito.** ADR-012 aceito; `jsdom` 31.0.1, `@testing-library/react` 16.3.3 e `@testing-library/dom` 10.4.2 fixados em `devDependencies`; ambiente por arquivo (`// @vitest-environment jsdom`); `ScoreView` simulado nos testes do `Composer`.
- **12.3 Testes de UI** — **Parcial.** Existem testes de histórico, afinação/capo/oitava, mídia/voz, círculo, BPM, salvamento, invariantes, entrada de notas, modos de seleção/edição, tom/modo grego persistido, quebra de linha, rótulos (inclusive faixa de estrutura) na partitura e seleção/ViewState. Faltam atalhos e tela de ajuda.
- **12.4 Fixtures e testes de propriedade** — **Pendente.** Ver 2.9.
- **12.5 Cobertura dos vetores de teoria e digitação** — **Parcial.** Completar 3.5 e 5.5/5.6.
- **12.6 Verificações manuais** — **Parcial.** Feitas: MuseScore 4 e alphaTab/Chromium (render, seleção de compassos e de elementos individuais, cores de voz e destaque de seleção/reprodução nos três fundos, clique em nota, reprodução da seleção/peça, pausa/retomada e andamento). Faltam: MuseScore Mobile, PWA em modo avião, escuta no celular, outros navegadores, revisão humana da digitação em 2–3 peças.

## 13. PWA, backup e acabamento (M13)

- **13.1 Manifest + service worker + cache offline** — **Pendente.**
- **13.2 Recursos 100% offline no build** — **Parcial.** Bravura/alphaTab ok; Iosevka corrigida (11.2), falta cache offline (13.1); remover dependência de CDN do esboço copiado para `dist` ou retirar o link.
- **13.3 Backup exportar/importar** — **Pendente.** Um único arquivo JSON com projeto + `ViewState` + preferências.
- **13.4 Interface de celular** — **Pendente.** Gavetas/abas, alvos de 44 px, dicas ao toque, braço em visão reduzida.
- **13.5 Desempenho** — **Pendente.**
- **13.6 Documentação final** — **Parcial.** Consolidar após as fases.

## 14. Decisões

### 14.1 Abertas

- **Definição técnica pendente (não é escolha de produto):** fórmula do custo para notas repetidas (P7), a ser proposta e aprovada antes de codificar (item 5.5); campos de `Annotation` (item 2.3). Lista inicial de progressões da coluna esquerda (item 7.11: I–V–vi–IV, I–IV–V–I, vi–IV–I–V, ii–V–I, i–VI–III–VII), editável em `src/core/theory/progressions.ts`, a confirmar/ajustar. Pesos e limiares iniciais da dificuldade por compasso (item 7.12: span, saltos de mão, trocas de corda), confirmados no ADR-011 e a validar no uso real. Detalhamento do bloco de acompanhamento da voz 2 ao efetivar acorde (item 10.4: figura, vozes e conflito com notas já existentes na voz 2), a definir na tarefa 10.4. Melhoria de UX futura no item 10.2: hoje `aria-pressed` dos chips de tom indica o tom atual/declarado, não o detectado; a sugestão detectada só se distingue pela dica (`reason: "tom detectado"`). Estudar marca visual não dependente de cor (ex.: rótulo/ícone “detectado”) e estado acessível próprio para o chip sugerido, sem confundir com o tom aplicado.

### 14.2 Decisões registradas (P1–P10)

| ID | Decisão |
|---|---|
| **P1** | Rótulos de seção são exportados no MusicXML como **marcas de ensaio**. |
| **P2** | Efetivar sugestão de acorde grava a cifra (`Annotation`) **e** um bloco de acompanhamento na voz 2, do tempo 1 até o fim do compasso, sem sobrescrever notas existentes, desfazível. |
| **P3** | Encerrada como não-pendência: “3 notas por corda” é o sistema **3NPS**, compreendido como forma de entender o braço; numeração por altura a partir da corda grave. |
| **P4** | CAGED: derivar as **cinco formas reais** do acorde (substitui a aproximação atual). |
| **P5** | Grafia enarmônica **completa por tom**, aceitando acidentes dobrados (F𝄪, B𝄫 etc.) quando a grafia teórica exigir. |
| **P6** | `song-of-storms.gp5`: analisar quando o arquivo estiver disponível, **sem virar critério de aceite**. |
| **P7** | Notas repetidas: **sem preferência fixa** por corda aguda/grave; o custo decide. A fórmula do custo será definida em tarefa própria e aprovada antes de codificar. |
| **P8** | Quantização padrão do MIDI: **1/16 (120 ticks)**. A velocidade de reprodução pode ser ajustada ao vivo (batidas por segundo/BPM), com cursor sincronizado ao longo da pauta/tablatura e rolagem automática. |
| **P9** | Capô no modo Teoria: aplicar **ao braço e às formas**. |
| **P10** | Troca de afinação/capo preserva alturas: posição manual adapta a casa na mesma corda; se não couber, o algoritmo de sugestão escolhe a nova corda/casa. “Manter casas” não existe. Nota inalcançável fica na partitura sem posição na tablatura, sinalizada com anel + cor, sem soar no playback e exportada no MusicXML para o MuseScore lidar. Oitava global muda a altura e recalcula a posição contra o braço real. “Voltar às sugestões” é ação explícita do usuário sobre a tablatura (botão/menu de contexto), com desfazer. |

### 14.3 Decisões do processo e do produto

| Tema | Decisão |
|---|---|
| Fonte da verdade | Documentação original completa restaurada em `docs/`; desvios vão para ADR/`status.md`. |
| Foco | Estudo e rascunho de música continuam o objetivo. Adaptar peças existentes mantém a mesma prioridade do rascunho (decisão 9b); a próxima frente é fechar M9/M10 com foco em autoria (decisão 2a). |
| Tablatura própria × alphaTab | Migrar a interação e o áudio da Composição para o alphaTab e aposentar a tablatura própria; concluído em 2026-12-25 (ADR-008). |
| Vista `acordes` do círculo | Mantida e oficializada em `docs/ui-spec.md` (teoria e composição). |
| Persistência | Manter IndexedDB nativo (ADR-015): um projeto por vez, opcional; backup em um único JSON com projeto + `ViewState` + preferências. |
| Fontes | Iosevka 400/500 em woff2, licença SIL OFL confirmada; Bravura via alphaTab; Fira Code/Fantasque apenas futuras. |
| Nova composição | Sem diálogo: 4/4, 8 compassos, 90 BPM; “levar para composição” cria com tom, modo e escala da Teoria. |
| Rótulo de seção no desenho | Um só texto na tela: o marcador de seção nativo do alphaTab (`NotationElement.EffectMarker`, maior e acima da pauta). A sobreposição do app desenha só o colchete. A marca de ensaio continua no MusicXML exportado. |
| Troca de afinação/oitava | Alturas preservadas; posição manual adapta a casa na mesma corda, senão a sugestão escolhe; nota inalcançável fica fora da tablatura (anel + cor, sem playback, exportada no MusicXML); oitava global recalcula contra o braço real; “voltar às sugestões” é ação explícita na tablatura; “manter casas” não existe (P10). |
| Modos de seleção e edição | Seleção (padrão) seleciona compassos e as ações valem para todos os selecionados (ex.: oitava); edição escolhe notas individuais (altura, corda/casa, figura/duração, apagar) e inicia a entrada pela pauta ou pela linha da corda na tablatura. O clique na corda em edição nunca seleciona o compasso inteiro, e o host do alphaTab não permite seleção nativa de texto. |
| Spikes | S1 (alphaTab), S3 (áudio) e S4 (MuseScore 4) fechados; S2 (fontes offline) pendente (fontes já corretas no build, falta o PWA). |

### 14.4 Desvios registrados (dívida)

- Faltam atalhos/ajuda e troca de tônica nos testes de UI; sem galeria e sem teste de contraste dos tokens (11.5, 11.6, 12.3).
- PWA/backup/offline completos ausentes (13.1–13.4).

## 15. Depois desta fase (opcional, cada um com ADR)

- **15.1** Uso completo por teclado e leitor de tela.
- **15.2** Esquemas de alto contraste/daltonismo.
- **15.3** Soundfont de violão.
- **15.4** Entrada rápida em ABC.
- **15.5** Importador de PDF por OMR.
- **15.6** Android (Capacitor).
- **15.7** Troca da fonte musical.

---

## Apêndice — correspondência com os marcos antigos

| Antigo | Itens do novo roadmap |
|---|---|
| M0 | 1.1, 1.2 |
| M1 | 2.1, 2.4, 2.5 |
| M2 | 2.6, 5.4 |
| M3 | 5.1–5.3, 5.5, 5.6 |
| M4 | 8.1–8.3 |
| M5 | 1.2, 1.3, 11.1–11.8, 12.2 |
| M6 | 3.1–3.7 |
| M7 | 4.1–4.8 |
| M8 | 4.4, 4.5, 9.1, 9.4 |
| M9 | 6.1–6.7 |
| M10 | 2.2, 2.3, 7.1–7.10, 7.14 |
| M11 | 2.8, 7.11–7.13, 9.2, 9.3 |
| M12 | 3.7, 10.1–10.5 |
| M13 | 2.9, 12.3–12.6, 13.1–13.6 |
