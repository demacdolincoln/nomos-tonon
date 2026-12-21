# ADR-003: Modelo exportável separado da visualização

Status: aceita
Data: 2026-12-21

## Contexto

Quebras de linha, fundo e seleção não pertencem à partitura musical exportável.

## Decisão

Criar `Score` para dados persistidos/exportáveis e `ViewState` para estado visual. Seleção e prévias ficam em stores efêmeros.

## Consequências

Exportação ignora estado visual sem transformações especiais espalhadas pela UI.
