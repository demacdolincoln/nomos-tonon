# ADR-015: Projeto salvo com IndexedDB nativo

Status: aceito
Data: 2026-12-22

## Contexto
Guardar o projeto aberto e as escolhas de digitação. O plano previa Dexie.

## Opções
1. IndexedDB nativo: sem dependência; basta para um projeto.
2. Dexie: útil com vários projetos e consultas, mas é dependência nova.

## Decisão
IndexedDB nativo em `services/storage`. Um projeto por vez, opcional e desligado por padrão.
Desligar apaga a cópia guardada. A preferência fica em `localStorage`.

## Consequências
Rever se houver vários projetos. Não substitui backup: exporte o MusicXML.

## Verificação
`tests/core/storage.test.ts` (formato) e recarga da página no navegador.
