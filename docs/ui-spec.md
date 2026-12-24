# Especificação da interface

Sem especificação explícita aqui não se deve inventar comportamento. Ambiguidades são pendências em `roadmap.md`.

## Estrutura comum

Barra superior: atalhos, alternância Teoria/Composição, título, ação "levar para composição" no modo teoria e menu de tema/esquema de cores.

O fundo da partitura é local ao cartão da partitura e separado do tema.

## Princípios

- Interface densa e discreta.
- Opções únicas são texto sublinhado.
- Chips são usados para tons, acordes e itens equivalentes.
- Ações pontuais são ícones.
- Cor nunca é única.
- Dicas aparecem em hover e toque.
- Desktop usa ícones pequenos; celular usa alvos de 44 px.

## Modo teoria

Três colunas e, abaixo, o braço.

### Coluna esquerda

Tom/modo, armadura, escala com arcos e comparação de modos.

### Coluna central

Círculo quintas/tonal, campo harmônico, dominantes secundários e empréstimo modal.

### Coluna direita

Acorde selecionado e formas adaptadas à afinação.

### Braço

Controles para todas as notas, CAGED, 3 por corda e pentatônica. Controle de exibição, rótulo, celular e posição.

## Modo composição

Três colunas, partitura central e braço inferior.

### Coluna esquerda

Visão geral, tom, círculo, escala, campo harmônico e progressões.

### Centro

Mídia, seleção, fundo da partitura, pauta/tab, duas vozes e entrada de notas.

### Direita

Nota selecionada, digitações alternativas, acorde do compasso e dificuldade.

## Estados do círculo

Prioridade:

1. Progressão selecionada.
2. Acorde do campo selecionado.
3. Próximos acordes.
4. Compasso selecionado.
5. Nenhuma seleção.

## Atalhos

Os atalhos vivem em `shortcuts.ts` e devem ser refletidos pela ajuda.

## Nota de implementação: pauta (M9)

A pauta e a tablatura centrais são desenhadas pelo alphaTab (ADR-008), a partir do MusicXML que o
próprio app exporta. Pendência: destacar os compassos selecionados também nessa pauta (hoje o
destaque só aparece na tablatura própria do app, logo abaixo dela).

- Espaco: tocar/pausar.
- 1/2: voz.
- Setas: movimento de nota, corda e oitava.
- Ctrl+Enter: quebra de linha.
- R: rótulo.
- Shift+clique: soma seleção.
- Enter/Esc: efetivar/descartar.
- Ctrl+Z/Ctrl+Shift+Z: desfazer/refazer.
