# ADR-001: Núcleo puro

Status: aceita
Data: 2026-12-21

## Contexto

Teoria, modelos e formatos precisam ser testáveis sem navegador, React ou armazenamento.

## Decisão

Todo conteúdo de `src/core/` usa TypeScript puro e APIs padrão ou bibliotecas aprovadas. Não importa React, DOM, rede ou IndexedDB.

## Consequências

O núcleo é reutilizável por UI, testes e ferramentas de formato.
