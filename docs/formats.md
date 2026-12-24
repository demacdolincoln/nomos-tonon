# Importação e exportação

## Entrada

- MIDI.
- MusicXML.
- GP3, GP4 e GP5 por alphaTab ou parser próprio; ADR-002 define a estratégia.
- Versões não suportadas retornam `ImportError` tipado.
- Dados sujos produzem avisos; não são interpretados como verdade silenciosamente.

## MIDI

- Quantização inicial padrão: 1/16 (120 ticks), configurável depois (P8).
- Nota MIDI não contém corda ou casa.
- Não usar MIDI como fonte de digitação.

## GP

- Importar trilhas, notas, afinação e capo.
- Efeitos ignorados devem gerar avisos.
- Fixture real é amostra, não especificação.

## MusicXML

- Exportar a pauta final, tablatura, cifras (`Annotation`), marcas de ensaio dos rótulos de seção (P1) e dados de notas.
- Não exportar quebras de linha.
- Não exportar fundo da partitura, seleção ou prévias.
- M4 testa abertura no MuseScore 4 e MuseScore Mobile.

## Erros

Usar `ImportError` com código e posição. Não lançar strings ou erros sem contexto.
