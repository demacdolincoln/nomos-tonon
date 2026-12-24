# Plano de implementação (v2)

> Nota de vigência (2026-12-24): este é o plano original restaurado como referência histórica. O plano ativo é `docs/roadmap.md`, que substitui M0–M13 pela numeração hierárquica e registra as decisões fechadas. Onde houver divergência, valem `roadmap.md`, `ui-spec.md`, `design-system.md`, `theory.md` e os ADRs.

Status: proposta para substituir `docs/roadmap.md` depois de revisada. Base: roadmap v1, esboços de interface e decisões de design tomadas na fase de discussão.

Regra herdada: trabalhe apenas no marco ativo. Um marco só termina quando todos os critérios de aceite passam e a documentação afetada está atualizada.

---

## 1. O que mudou desde o roadmap v1

- **Dois modos** de uso, Teoria e Composição, sobre um design system comum.
- **Teoria vira marco próprio e vem antes do editor.** Ela não depende do alphaTab e já entrega valor cedo.
- **Áudio básico antes do editor:** ouvir escala, acorde, progressão e prévias de sugestão. Soundfont de violão fica para depois.
- **Formatos de entrada:** GP3, GP4 e GP5 (o alphaTab lê GP3 a GP7). MIDI e MusicXML como antes.
- **Dados novos:** rótulos de seção (`SectionLabel`) no modelo; quebras de linha e fundo da partitura como **estado de visualização**, fora do modelo exportável.
- **Aparência:** tema claro/escuro, fundo da partitura (claro, papel, escuro), cores derivadas do viridis, fonte Iosevka, símbolos musicais com a Bravura.
- **Fora desta fase:** uso só por teclado e leitor de tela (versão futura), esquemas de cor alternativos e troca da fonte musical.

## 2. Decisões já fechadas

Detalhes em `docs/ui-spec.md` e `docs/design-system.md`.

| Tema | Decisão |
|---|---|
| Modos | Teoria e Composição, alternados no topo. Ícone "levar tom e escala para a composição" no modo teoria. |
| Afinação | Parâmetro único e obrigatório (ADR-004). Composição: linha "Afinação: Padrão · capo 0" abre um painel (predefinições, nota por corda, capo). Teoria: dropdown dentro de "Formas no braço". |
| Rótulos | Texto livre usado como nome de seção. Mesmo texto, mesma seção e mesma cor. Marcação por colchete acima dos compassos; faixa de estrutura opcional. Sem arcos. |
| Quebra de linha | Só exibição. Não vai ao MusicXML. |
| Círculo | Alternância discreta `quintas / tonal` (checkbox `role="switch"`) no canto superior direito. Sem opção de peça inteira. |
| Fundo da partitura | Claro, papel ou escuro. Padrão: tema claro usa claro; tema escuro usa papel. Escolha manual persiste. |
| Controles | Grupos de opção única viram texto pequeno com a opção ativa sublinhada. Pastilhas (chips) continuam para tons, acordes do campo e itens parecidos. |
| Acessibilidade agora | Cor nunca é a única informação; contraste mínimo; elementos semânticos baratos (`button`, `label`, `aria-label` em ícones). Sem critério de aceite de teclado/leitor de tela. |
| Celular | Alvos de toque de 44 px ou mais **só** na interface de celular. No desktop, ícones pequenos. |

## 3. Alterações nos documentos existentes

| Arquivo | Alteração |
|---|---|
| `AGENTS.md` | Substituir pela v2 (regras de UI, tokens, glifos, estado de visualização, fluxo de trabalho). |
| `docs/roadmap.md` | Substituir pelas seções 5 a 7 deste plano. |
| `docs/architecture.md` | Incluir pastas e módulos da seção 4. Acrescentar `public/fonts/`. |
| `docs/domain-model.md` | Adicionar `SectionLabel` e a separação `Score` x `ViewState` (seção 4.2). Capo continua em `Track`. |
| `docs/formats.md` | Entrada: GP3, GP4 e GP5. Exportação: MusicXML sem quebras de linha. Rótulos: ver pendência P1. |
| `docs/testing.md` | Fixtures viram **amostras**, não especificação. Ver seção 8. |
| `docs/adr/README.md` | Incluir a lista da seção 9. |
| Novos | `docs/ui-spec.md`, `docs/design-system.md`, `docs/theory.md`, `docs/vibecoding.md`, `docs/templates.md`, `docs/status.md`, `src/ui/styles/tokens.css`. |

## 4. Acréscimos à arquitetura

### 4.1 Pastas

```
src/
  core/
    theory/
      pitch.ts        classes de altura, grafia (♯/♭), intervalos
      scale.ts        modos, escalas, graus
      harmony.ts      acordes diatônicos, funções, dominantes secundários, empréstimo modal
      circle.ts       posições no círculo (quintas e tonal), armadura
      fretboard.ts    sistemas do braço (todas, 3 por corda, pentatônica, CAGED)
      shapes.ts       formas de acorde e adaptação à afinação
      keydetect.ts    detecção de tom (M12)
  services/
    audio/            prévias e reprodução (M8)
    render/           alphaTab + camada de sobreposição (M9)
    storage/          Dexie: projetos, preferências
  state/
    scoreStore, selectionStore, viewStore, theoryStore, audioStore
  ui/
    styles/           tokens.css, base.css
    shell/            TopBar, ModeSwitch, ThemeMenu, ShortcutHelp
    shared/           Tooltip, Switch, OptionGroup, IconButton, Chip, ChordDiagram,
                      KeySignature, MusicGlyph
    theory/           Circle, ScaleArcs, ModeComparator, HarmonicField, ExtraChords,
                      ChordShapes, Fretboard
    score/            ScoreView, MediaBar, SelectionToolbar, LabelsOverlay,
                      LeftPanel, RightPanel, TuningPanel
public/fonts/         Iosevka, Bravura (woff2)
```

### 4.2 Dados

- **`Score` (modelo, persistido e exportável):** compassos, trilhas, vozes, notas, anotações de cifra, `sections: SectionLabel[]`.
- **`SectionLabel`:** `{ startMeasure: number; endMeasure: number; text: string }`. A cor vem do texto (função pura), não é armazenada.
- **`ViewState` (persistido junto ao projeto, **não** exportável):** `lineBreaksAfter: number[]` e `scoreBackground: "light" | "paper" | "dark" | null` (nulo segue o padrão do tema). Seleção e prévias são estado efêmero em `selectionStore`.
- **Preferências globais (IndexedDB):** tema, esquema de cores, modo atual, opções do braço.
- Mudar a afinação de uma peça mantém as alturas e recalcula as posições sugeridas. Posições manuais que ficarem impossíveis são sinalizadas, nunca alteradas em silêncio. Há uma operação explícita separada que mantém as casas.

---

## 5. Roadmap v2

Convenção: cada tarefa abaixo cabe em um PR pequeno. Tamanho relativo: S, M, L.

### M0 — Base do projeto (S)
Sem mudanças em relação ao v1. Acrescentar: script `npm run check` (typecheck, lint, test).
**Aceite:** como no v1, mais `npm run check` passando.

### M1 — Modelo e importação MIDI (M)
Como no v1. Testes de propriedade antes dos testes de valor exato (seção 8).
**Aceite:** como no v1.

### M2 — Importação GP3–GP5 e afinação (M)
- ADR-002 (alphaTab ou parser próprio).
- Importador GP3, GP4 e GP5; afinação e capo por trilha; avisos para efeitos ignorados.
- Helper para criar afinações (padrão, Drop D, DADGAD, personalizada).
**Aceite:** fixture GP5 importa com invariantes válidas; arquivos GP3/GP4 de amostra importam sem erro; versão não suportada devolve `ImportError` tipado.

### M3 — Digitação sugerida (L)
Como no v1 (`docs/fingering.md`). Incluir recálculo ao trocar a afinação e sinalização de posições manuais impossíveis.
**Aceite:** como no v1, mais teste de troca de afinação.

### M4 — Exportação MusicXML (M)
Como no v1. Quebras de linha **não** são exportadas.
**Aceite:** como no v1.

### M5 — Shell e design system (M)
- Tokens (`tokens.css`), tema claro/escuro persistido, fontes empacotadas (Iosevka, Bravura).
- Componentes de `ui/shared` e `ui/shell` conforme `docs/ui-spec.md`.
- Rota de desenvolvimento `/dev/gallery` com todos os componentes nos três fundos (claro, escuro, papel), para revisão visual humana.
- Teste automático de contraste calculado a partir dos tokens.
**Aceite:** galeria completa; teste de contraste passa (texto ≥ 4,5:1; elementos gráficos ≥ 3:1, ou com contorno); troca de tema persiste após recarregar; funciona offline.

### M6 — Núcleo de teoria (L)
Implementar `docs/theory.md` em `core/theory` com testes (vetores de teste do documento).
**Aceite:** todos os vetores passam; nenhum módulo importa React; afinação é sempre parâmetro.

### M7 — Modo teoria: interface (L)
Tela completa conforme `ui-spec.md` seção 4: tom e modo, escala em arcos, comparar modos, círculo com alternância quintas/tonal, campo harmônico com dominantes secundários e empréstimo modal, formas no braço com afinação, braço com sistemas, visão de celular. Botões de play ficam inativos até o M8.
**Aceite:** checklist manual da seção 4 do `ui-spec.md`; testes de componente para seleção, troca de tônica e troca de afinação; revisão visual nos dois temas.

### M8 — Áudio básico (M)
- ADR-009 (motor de áudio).
- `services/audio`: tocar notas, acorde, escala, progressão; parar; escalonamento por ticks.
- Ligar os play do modo teoria.
**Aceite:** os play do modo teoria funcionam; teste automatizado do agendamento com contexto simulado; verificação auditiva registrada em `docs/status.md`.

### M9 — Renderização e seleção (L)
- **Spike S1 primeiro** (seção 6).
- `services/render`: alphaTab em pauta + tablatura; fundos claro, papel e escuro; duas vozes com cores e direção de haste.
- Seleção de compassos (clique; Shift+clique soma); camada de sobreposição para seleção, rótulos, quebras de linha e marcação de nota fora da escala.
**Aceite:** abrir fixture GP5 e ver pauta e tab; trocar o fundo da partitura sem recarregar; selecionar um e vários compassos; sobreposições alinhadas após redimensionar.

### M10 — Edição (L)
- Entrada de notas pela pauta e por casa digitada sobre a corda na tablatura; vozes 1 e 2.
- Subir e descer uma oitava; quebra de linha (visualização); rótulos de seção com colchete e cor; desfazer/refazer.
- Digitação manual (`positionSource: "manual"`); persistência em Dexie.
**Aceite:** editar, recarregar e manter alterações; invariantes válidas após cada operação; exportação ignora quebras de linha.

### M11 — Modo composição: painéis (L)
- Coluna esquerda (visão geral, tons com dicas, círculo com os estados, escala, campo harmônico, progressões) e coluna direita (nota selecionada, alternativas de digitação, dificuldade).
- Barra de mídia: tocar seleção ou tudo; tocar só a voz 1, a voz 2 ou ambas; painel de afinação e capo; faixa do braço sincronizada.
**Aceite:** checklist manual da seção 5 do `ui-spec.md`; os estados do círculo respondem à seleção; tocar seleção e voz funciona.

### M12 — Sugestões (L)
- ADR-011 (detecção de tom).
- Detecção de tom e modo (sugestão, nunca verdade); sugestão de acordes por compasso; próximos acordes possíveis.
- Prévia (tocar e notas fantasmas); efetivar (`Enter`) e descartar (`Esc`); alternativas de digitação de nota e de acorde.
**Aceite:** sugestões aceitas viram `Annotation` e aparecem no MusicXML; descartar não altera o modelo.

### M13 — Polimento e PWA (M)
Offline completo, backup (exportar e importar projeto), desempenho, interface de celular (alvos de 44 px), documentação final.

### Depois (opcionais, cada um com ADR)
M14 Android (Capacitor), entrada rápida em ABC, soundfont de violão, importador de PDF por OMR, esquemas de cor de alto contraste e daltonismo, troca da fonte musical, **uso só por teclado e leitor de tela**.

---

## 6. Spikes e riscos

Cada spike tem tempo máximo (1 a 2 sessões), produz um mini protótipo descartável e termina em um ADR.

| Spike | Pergunta | Quando |
|---|---|---|
| S1 alphaTab | É possível: mapear clique para compasso e batida; realçar seleção; posicionar sobreposições com os limites que a biblioteca fornece; colorir por voz; aplicar os três fundos; tocar só uma voz? Como capturar a digitação de uma casa sobre a corda? | Antes do M9 |
| S2 Fontes offline | Iosevka e Bravura empacotadas em woff2, em cache pelo service worker, e funcionando no PWA instalado? | Dentro do M5 |
| S3 Áudio | A mesma engine serve para prévias e para reprodução da partitura? Qual a latência aceitável? | Antes do M8 |
| S4 MuseScore | O MusicXML abre no MuseScore 4 com tablatura e cifras? | M4 (teste manual) |

Outros riscos: combinação de acordes na digitação (limitar a 200 candidatos); fidelidade de GP3/GP4 com efeitos; licenças (confirmar nos repositórios de alphaTab, Iosevka, Bravura, Tone.js antes de empacotar).

## 7. Pendências (decisões abertas)

Registrar aqui qualquer dúvida de decisão musical ou de produto. Não resolver em silêncio.

- [ ] **P1.** Rótulos de seção vão ao MusicXML (marcas de ensaio) ou ficam só no app? Padrão atual: só no app.
- [ ] **P2.** O que "efetivar" escreve numa sugestão de acorde: só a cifra (`Annotation`) ou também notas de acompanhamento? Padrão atual: só a cifra.
- [ ] **P3.** Numeração das posições de "3 notas por corda": por altura a partir da corda grave (atual) ou a partir da tônica?
- [ ] **P4.** CAGED: usar janelas de casas aproximadas (atual) ou derivar as cinco formas reais do acorde?
- [ ] **P5.** Grafia enarmônica (♯ ou ♭) completa por tom, em vez da regra simplificada de `docs/theory.md`.
- [ ] **P6.** Tonalidade real de `song-of-storms.gp5` (a armadura diz Dó maior).
- [ ] **P7.** Preferência entre corda alta ou baixa em notas repetidas.
- [ ] **P8.** Quantização padrão para MIDI de performance.
- [ ] **P9.** Capo no modo teoria: aplicar ao braço e às formas?

## 8. Estratégia de testes (revisão)

- **Fixtures são amostras, não especificação.** Os arquivos reais cobrem o importador de forma ampla, mas nenhum deve ser tratado como padrão de todos os arquivos futuros.
- **Testes de propriedade primeiro:** importar não lança erro (ou devolve `ImportError` tipado), o resultado passa em `assertValidScore`, campos obrigatórios existem, avisos são devolvidos para dados sujos.
- **Valores exatos** de uma fixture (número de notas, tempo) ficam como teste de regressão separado, rotulado como tal.
- **Teoria:** testes com os vetores de `docs/theory.md`.
- **Digitação:** invariantes mais a métrica contra o GP5, como termômetro (limiar de 80% é referência).
- **Interface:** testes de componente só para lógica de interação (seleção, troca de tônica, atalhos, estados do círculo), com jsdom e Testing Library (ADR-012). Sem asserção de pixel. A revisão visual é humana, pela galeria.
- **Contraste:** teste automático calculado a partir de `tokens.css`.
- **Manuais registrados em `docs/status.md`:** MuseScore 4, MuseScore Mobile, PWA em modo avião, escuta.

## 9. ADRs a criar

| ADR | Tema | Marco |
|---|---|---|
| 002 | Leitura de GP (alphaTab ou parser próprio) | M2 |
| 005 | Estilos: variáveis CSS + CSS Modules, sem framework de CSS | M5 |
| 006 | Fontes e licenças (Iosevka, Bravura; Fira Code e Fantasque opcionais) | M5 |
| 007 | Tema e tokens de cor (viridis, três fundos) | M5 |
| 008 | Integração com alphaTab (seleção, sobreposição, vozes) | M9 |
| 009 | Motor de áudio | M8 |
| 010 | Estado de visualização separado do modelo | M5 |
| 011 | Detecção de tom | M12 |
| 012 | Bibliotecas de teste de interface | M5 |
