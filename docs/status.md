# Status

**Marco ativo:** M9/M10 — pauta real e ferramentas de adaptação
**Última atualização:** 2026-12-23

## Feito

- Documentação v2 incorporada ao repositório.
- M0: projeto React + TypeScript + Vite, `npm run check` e lint de pureza do núcleo.
- Modo Teoria completo, exceto áudio de progressão: tom e modo (campo de texto e seletor),
  armadura em mini pauta, escala em arcos, comparação de modos, círculo com as três vistas
  (quintas, tonal, acordes — ligada ao campo harmônico, empréstimo modal e dominantes
  secundários), campo harmônico com funções, formas de acorde adaptadas à afinação, sistemas do
  braço (todas, CAGED, 3 por corda, pentatônica) com posições e visão de celular, seletor de
  tema (sistema/claro/escuro, persistido), áudio da escala e do acorde (ADR-009, aprovado pelo
  usuário).
- M1: modelo de domínio e leitor de MIDI próprio (ADR-014, proposta), com separação de vozes e
  estimativa de duração para arquivos sem ela.
- M3: digitação sugerida (Viterbi, `docs/fingering.md`), com oitava automática e evitando reusar
  cordas que ainda soam.
- M4: exportação MusicXML (pauta 8vb + tablatura, até duas vozes, ligaduras, instrumento "Violão
  clássico"). Conferido no MuseScore pelo usuário: figuras, tempos e alturas corretos.
- M9 (primeira fatia): pauta e tablatura reais via alphaTab (ADR-008, aceito), a partir do
  MusicXML já exportado; só leitura, sem o player do alphaTab (a reprodução continua pelo Web
  Audio). Três fundos da partitura (claro, papel, escuro), cores seguindo os tokens do tema.
- M10 (parcial): correção manual de corda/casa por nota, projeto salvo no navegador (interruptor,
  desligado por padrão, IndexedDB nativo — ADR-015), ritmo desenhado na tablatura própria
  (figuras, barras, pausas, ligaduras), andamento (50/75/100%), seleção de vários compassos
  (Shift+clique), escolha de faixa, adicionar/remover baixos (voz 2).
- Direção A (ferramentas de adaptação) concluída.

## Em andamento

- M9: a seleção de compassos ainda não é destacada visualmente na pauta do alphaTab (só na
  tablatura própria, abaixo dela). Ver ADR-008.
- M1 a M4 foram feitos fora da ordem do roadmap, a pedido do usuário; ADR-013 e ADR-014 seguem
  como proposta (aguardando revisão).

## Próximo passo exato

- Revisar e aceitar (ou ajustar) os ADRs em aberto: 013 (base técnica), 014 (leitor de MIDI).
- Decidir a próxima etapa: sincronizar a seleção com a pauta do alphaTab, tratar quiálteras, ou
  M12 (sugestões para composição original, distinto de adaptar uma peça existente).
- Testes locais do usuário (arquivos não estão no repositório, só usados para verificação):
  - An Dro (Carlos Núñez): 561 notas, 48 compassos, uma voz, sem avisos.
  - Battle of Aughrim: duas faixas (uma sem duração, descartada), 428 notas, 33 compassos, duas
    vozes, trechos com mais de duas vozes notificados.

## Decisões recentes

- Teoria precede o editor de composição.
- `Score` e `ViewState` serão separados.
- Afinação é sempre parâmetro.
- O estado atual é documentado antes do M0.
- Direção de desenvolvimento combinada com o usuário: adaptação de peças existentes (MIDI →
  violão) antes das sugestões de composição original do M12.

## Pendências abertas

- Ver a lista P1–P9 em `docs/roadmap.md`.
- Fontes Iosevka (`public/fonts/Iosevka-*.woff2`) nunca foram adicionadas ao repositório: a
  interface cai no fallback do sistema. A fonte Bravura, usada pelo alphaTab, já está resolvida
  (copiada pelo plugin `@coderline/alphatab-vite`), sem depender de rede.

## Verificações manuais

| Data | Item | Resultado |
|---|---|---|
| 2026-12-22 | MuseScore 4 (usuário) | Figuras, tempos e alturas corretos; instrumento corrigido para violão clássico |
| 2026-12-23 | alphaTab: fonte e três fundos (Chromium) | OK, nos dois arquivos de amostra do usuário |
| — | MuseScore Mobile | não realizada |
| — | PWA em modo avião | não realizada |
| — | Escuta em celular | não realizada |
