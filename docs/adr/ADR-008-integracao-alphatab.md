# ADR-008: Integração com alphaTab

Status: aceito (migração concluída em 2026-12-25; substitui a primeira fatia só-leitura)
Data: 2026-12-23

## Contexto

O M9 pede pauta e tablatura de verdade, não a tablatura ASCII provisória do M3/M10.
`AGENTS.md` proíbe carregar fontes ou scripts de rede: tudo precisa ir no build (PWA offline).

## Opções

1. **alphaTab** (`@coderline/alphatab`), com o plugin oficial `@coderline/alphatab-vite`: motor de
   renderização em SVG, com a fonte Bravura (SMuFL) e um soundfont já embutidos no próprio pacote.
   O plugin copia esses arquivos para a saída do build, então nada é buscado em outro domínio.
2. Escrever um motor de desenho de partitura próprio: controle total, mas é um projeto grande por
   si só, e o próprio roadmap (spike S1) já previa usar o alphaTab.

## Decisão

Usar `@coderline/alphatab` (versão exata 1.9.0, não a pré-release) e `@coderline/alphatab-vite`
(mesma versão) como dependências novas. `vite.config.ts` registra o plugin, que copia a fonte
Bravura e o soundfont para `dist/font/` e `dist/soundfont/` no build.

`settings.core.fontDirectory` é apontado manualmente para `${BASE_URL}font/`, porque o padrão do
pacote resolve a pasta a partir de onde o JavaScript do bundle fica (`dist/assets/`), não da raiz
do site para onde o plugin copia a fonte.

Na primeira fatia (2026-12-23), o alphaTab **só desenhava** (pauta + tablatura), a partir do
MusicXML que o próprio app já exporta (`core/formats/musicxml.ts`): não havia duas fontes de
verdade para o ritmo. `settings.player.playerMode` ficava `Disabled` e a reprodução continuava
pelo player em Web Audio já existente (`services/audio`), como o spike S3 já tinha decidido.
Essa parte foi **superada** pela decisão final de 2026-12-25 abaixo.

## Consequências (primeira fatia, superadas em 2026-12-25)

- A pasta `src/ui/score/Rhythm.tsx` (ritmo desenhado à mão na tablatura ASCII) ficou mantida como
  estava: o alphaTab não a substituía nesta fatia, para não arriscar a interação de clicar numa
  nota para trocar a corda, que já funcionava ali.
- A seleção de compassos (clique, Shift+clique) ainda não era refletida visualmente na pauta do
  alphaTab, só na tablatura ASCII abaixo dela. Pendência para uma próxima fatia.
- Quiálteras continuam sem tratamento (herdado do MusicXML exportado).
- O ícone de tocar do alphaTab e o cursor de reprodução não são usados.

Essas consequências valem só para o estado de 2026-12-23; a decisão final de 2026-12-25
(substitui os itens de interação e áudio) está abaixo.

## Decisão posterior (2026-12-24)

A interação principal (seleção, entrada de notas, rótulos, quebras de linha e cursor de reprodução) será migrada para o alphaTab, e a tablatura própria em SVG (`Rhythm.tsx`) será aposentada. Enquanto a migração não termina, a tablatura própria é dívida técnica temporária documentada, não a solução final. O caminho padrão é o alphaTab; qualquer exceção exigiria novo ADR.

Ordem de migração: destacar seleção na pauta alphaTab (6.2), camada de sobreposição para rótulos/quebras de linha/fora da escala (6.3), entrada de notas e edição (7.6–7.9), cursor e rolagem da reprodução (9.2), e só então remover a tablatura própria (6.7).

## Decisão final (2026-12-25): interação e áudio no alphaTab

A migração da interação existente foi concluída antes dos itens novos de autoria (6.3,
7.6–7.9), a pedido do projeto: a tablatura ASCII não deveria continuar na interface enquanto o
alphaTab já desenha pauta e tablatura.

- **Áudio:** `settings.player.playerMode = PlayerMode.EnabledSynthesizer` e
  `settings.player.soundFont = "${BASE_URL}soundfont/sonivox.sf3"` (o plugin Vite copia o
  soundfont para o build; nada vem da rede). Play/pausar, andamento (`playbackSpeed`) e trecho
  selecionado (`playbackRange`) usam o motor do alphaTab. O player Web Audio e
  `services/audio/selection.ts` ficam somente no modo Teoria.
- **Interação:** `enableSeekToClick`, `enablePlaybackRangeSelection` e
  `resetPlaybackRangeOnClick` desligados; `core.includeNoteBounds = true`. O `pointerdown` é
  resolvido por coordenadas contra o `boundsLookup`: `noteHeadBounds` identifica a nota,
  `visualBounds` da batida identifica pausas/batidas e o `BarBounds` da linha clicada identifica
  o compasso (apenas a linha da pauta, não o sistema inteiro). Clique normal num compasso
  seleciona-o (e clique numa nota escolhe a nota no modelo por compasso + tick relativo + altura,
  com corda/casa quando vem da tablatura, invertendo a numeração de cordas do alphaTab);
  `Shift+clique` alterna o elemento atingido (nota, pausa/batida ou compasso) como item
  independente da seleção (`SelectionItem`), e cada item é desenhado por sua própria sobreposição
  alinhada ao `boundsLookup`. A nota escolhida recebe contorno tracejado. A cor da seleção usa
  `--color-selection-bg` com borda `--color-selection-border` (azul mais forte que
  `--color-accent-bg`, próprio por fundo/tema), para ser perceptível em todos os fundos.
- **Destaque de reprodução:** sem linha vertical de progresso. O compasso em execução recebe
  `--color-playing-bg` e borda `--color-playing-border` (borda superior mais espessa), apenas no
  `visualBounds` da linha da pauta; cada nota ativa (batida com tick dentro de
  `absolutePlaybackStart`/`playbackDuration`) ganha um anel com os mesmos tokens ao redor do
  `noteHeadBounds`, tanto na pauta quanto na tablatura. A sobreposição é atualizada por
  `playerPositionChanged` com deduplicação por compasso/notas, e limpa ao pausar ou parar; os
  helpers puros `measureAtTick` e `activeIdsAt` ficam em `services/render/playback.ts`.
- **Cores das vozes:** as cores de voz vêm de `--color-voice-1` e `--color-voice-2` do fundo
  local da partitura (`claro`, `papel`, `escuro`), aplicadas a cada `Voice.style` do alphaTab
  via `VoiceSubElement.Glyphs` (roxo para a voz 1, verde para a voz 2). Cores de glifos
  gerais, pauta e números vêm dos demais tokens do tema/fundo.
- **Reprodução da seleção:** como o alphaTab aceita um único `playbackRange`, a seleção não
  contígua toca do primeiro ao último compasso e salta as lacunas ajustando `tickPosition` em
  `playerPositionChanged`; o intervalo só é redefinido quando a seleção muda, para pausa e
  retomada não rebobinarem.
- **Remoção:** `src/ui/score/Rhythm.tsx` e a tablatura ASCII de `Composer.tsx` foram removidos,
  sem referências restantes no código. `src/core/model/rhythm.ts` permanece porque o exportador
  MusicXML usa `measureRhythm`.
- **Cursor nativo:** `settings.player.enableCursor = false` e
  `enableElementHighlighting = false` (o destaque de reprodução é a nossa sobreposição); a
  rolagem automática continua pelo motor do alphaTab e a seleção não depende do `.at-selection`.

### Verificação (2026-12-25)

- `npm run check` (18 arquivos, 79 testes, incluindo `locateNote`, `selectionSpans`,
  `toggleSelection`, `measuresOf`, `measureAtTick` e `activeIdsAt`) e `npm run build` passam.
- Conferido manualmente no Chromium (navegador do app), com um MIDI sintético de 4 compassos e
  duas vozes: renderização da pauta/tablatura, clique em compasso (apenas a linha do compasso
  é destacada, não o sistema inteiro), `Shift+clique` alternando nota, pausa/batida e compasso
  individualmente, `Esc`, clique em nota da tablatura (corda/casa corretas), troca de corda pelo
  picker, cores das vozes nos três fundos, tocar/pausar/retomar, andamento 50%, seleção 1+3
  pulando o compasso 2, destaque de reprodução em âmbar no compasso em execução (só na linha da
  pauta) e anel nas notas ativas da pauta/tablatura, limpo ao pausar e reposto ao retomar,
  rolagem automática mantida, sem cursor/highlight nativos do alphaTab, e sem erros no console
  (fora o 404 de `favicon.ico`).
- Ainda falta conferir em Firefox/Safari, celular e tela estreita, e a escuta humana.

## Verificação (primeira fatia)

Sem teste automatizado (a biblioteca desenha em SVG dentro do DOM real do navegador; o projeto já
usa revisão visual humana para isso, como o restante da interface). Verificado manualmente, via
Playwright, que:
- a fonte Bravura carrega sem erro, nos dois arquivos MIDI de amostra do usuário;
- os três fundos da partitura (claro, papel, escuro) deixam as notas e a pauta legíveis;
- duas vozes (voz 1 com hastes para cima, baixo com hastes para baixo), ligaduras, pausas e
  acordes aparecem corretamente no arquivo com duas faixas.

Falta conferir fora do Chromium e em telas estreitas (celular).
