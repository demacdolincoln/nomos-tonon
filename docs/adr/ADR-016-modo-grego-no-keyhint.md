# ADR-016: Modo grego preservado no keyHint

Status: aceita
Data: 2026-12-31

## Contexto

`Score.keyHint` guardava apenas `{ fifths, minor }`, o que distingue jônio de eólio mas perde os demais modos gregos. Ao escolher, por exemplo, Ré dórico na Composição ou levar esse tom/modo da Teoria, a armadura resultante (0 acidentes, menor) era relida como Lá eólio — inclusive ao recarregar o projeto salvo.

## Decisão

Estender `keyHint` com o campo opcional `mode?: Mode`:

- `keyHintFromKey(tonic, mode)` monta `{ fifths, minor, mode }`; `minor` continua indicando o relativo menor para compatibilidade com MIDI, exportação e registros antigos.
- `keyFromHint(hint)` usa `mode` quando presente e cai em jônio/eólio por `minor` quando ausente (arquivos MIDI e projetos antigos).
- `scaleFromKeyHint(fifths, minor, mode?)` usa o modo quando informado.
- O `keyHint` continua fazendo parte de `Score` e, portanto, é persistido com o projeto; a exportação MusicXML continua usando apenas `fifths`.

## Consequências

Modos gregos escolhidos ou transportados sobrevivem à recarga e à reabertura do projeto. Arquivos e projetos antigos continuam válidos sem migração. A escolha do modo não é estado de visualização nem altera as notas.
