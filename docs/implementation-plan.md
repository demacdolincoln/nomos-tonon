# Plano de implementação v2

Este documento consolida a proposta após os esboços de interface.
O plano ativo oficial é `roadmap.md`.

## Arquitetura

- Teoria antes do editor.
- Áudio básico antes do editor.
- GP3–GP5 por alphaTab.
- `Score` persistido/exportável separado de `ViewState`.
- Rótulos em `Score`; cor derivada do texto.
- Quebras de linha e fundo em `ViewState`.

## Sequência

M0 base → M1 MIDI → M2 GP → M3 digitação → M4 MusicXML → M5 shell/design → M6 teoria → M7 teoria UI → M8 áudio → M9 renderização → M10 edição → M11 composição UI → M12 sugestões → M13 PWA.

## Spikes

- S1 alphaTab antes do M9.
- S2 fontes offline dentro do M5.
- S3 áudio antes do M8.
- S4 MuseScore no M4.

## Depois

Cada item opcional exige ADR: Android, ABC, soundfont, OMR/PDF, esquemas adicionais de cor, mudança de fonte musical e suporte completo a teclado/leitor de tela.
