# ADR-009: Motor de áudio

Status: aceito
Data: 2026-12-21

## Contexto
Ouvir escala, acorde, progressão e prévias, offline e sem rede.

## Opções
1. Web Audio API: sem dependência; timbre precisa ser sintetizado.
2. Tone.js: agendamento pronto, mas é dependência nova.

## Decisão
Web Audio API, com corda dedilhada por Karplus-Strong. Soundfont de violão fica para depois.

## Consequências
`services/audio` agenda eventos em ticks (PPQ 480). A reprodução da partitura (M9/M11) deve
ser reavaliada contra o player do alphaTab (spike S3).

## Verificação
Testes com contexto simulado e escuta manual (registrar em `docs/status.md`).
