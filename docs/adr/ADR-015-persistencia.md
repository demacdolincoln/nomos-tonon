# ADR-015: Projeto salvo com IndexedDB nativo

Status: aceito
Data: 2026-12-22

## Contexto
Guardar o projeto aberto e as escolhas de digitação. O plano previa Dexie.

## Opções
1. IndexedDB nativo: sem dependência; basta para um projeto.
2. Dexie: útil com vários projetos e consultas, mas é dependência nova.

## Decisão (confirmada em 2026-12-24)
IndexedDB nativo em `services/storage`. Um projeto por vez, opcional e desligado por padrão.
Desligar apaga a cópia guardada. A preferência fica em `localStorage`. O backup de um projeto
(projeto + `ViewState` + preferências) será um único JSON exportável/importável (item 13.3).

## Consequências
Rever se houver vários projetos. O backup JSON cobre exportar/importar; a exportação MusicXML continua sendo a da partitura para o MuseScore.

## Verificação
`tests/core/storage.test.ts` (formato) e recarga da página no navegador.
