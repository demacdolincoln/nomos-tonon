# ADR-008: Integração com alphaTab

Status: aceito (só leitura; migração da interação decidida em 2026-12-24)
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

Nesta primeira fatia, o alphaTab **só desenha** (pauta + tablatura), a partir do MusicXML que o
próprio app já exporta (`core/formats/musicxml.ts`): não há duas fontes de verdade para o ritmo.
`settings.player.playerMode` fica `Disabled`: a reprodução continua pelo player em Web Audio já
existente (`services/audio`), como o spike S3 já tinha decidido.

## Consequências

- A pasta `src/ui/score/Rhythm.tsx` (ritmo desenhado à mão na tablatura ASCII) fica mantida como
  está: o alphaTab não a substitui nesta fatia, para não arriscar a interação de clicar numa nota
  para trocar a corda, que já funciona ali.
- A seleção de compassos (clique, Shift+clique) ainda não é refletida visualmente na pauta do
  alphaTab, só na tablatura ASCII abaixo dela. Pendência para uma próxima fatia.
- Quiálteras continuam sem tratamento (herdado do MusicXML exportado).
- O ícone de tocar do alphaTab e o cursor de reprodução não são usados.

## Decisão posterior (2026-12-24)

A interação principal (seleção, entrada de notas, rótulos, quebras de linha e cursor de reprodução) será migrada para o alphaTab, e a tablatura própria em SVG (`Rhythm.tsx`) será aposentada. Enquanto a migração não termina, a tablatura própria é dívida técnica temporária documentada, não a solução final. O caminho padrão é o alphaTab; qualquer exceção exigiria novo ADR.

Ordem de migração: destacar seleção na pauta alphaTab (6.2), camada de sobreposição para rótulos/quebras de linha/fora da escala (6.3), entrada de notas e edição (7.6–7.9), cursor e rolagem da reprodução (9.2), e só então remover a tablatura própria (6.7).

## Verificação

Sem teste automatizado (a biblioteca desenha em SVG dentro do DOM real do navegador; o projeto já
usa revisão visual humana para isso, como o restante da interface). Verificado manualmente, via
Playwright, que:
- a fonte Bravura carrega sem erro, nos dois arquivos MIDI de amostra do usuário;
- os três fundos da partitura (claro, papel, escuro) deixam as notas e a pauta legíveis;
- duas vozes (voz 1 com hastes para cima, baixo com hastes para baixo), ligaduras, pausas e
  acordes aparecem corretamente no arquivo com duas faixas.

Falta conferir fora do Chromium e em telas estreitas (celular).
