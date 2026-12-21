# Design system

Os valores oficiais vivem em `src/ui/styles/tokens.css`.
Componentes não usam hexadecimais diretos.

## Fundamentos

- Base viridis azul/indigo/verde.
- Tema escuro sem preto puro.
- Fundos claro, papel e escuro.
- Cor nunca é a única informação.
- Texto ≥ 4,5:1; elementos gráficos ≥ 3:1.

## Tipografia

- Interface: Iosevka.
- Monoespaços alternativas futuras: Fira Code e Fantasque Sans Mono.
- Ligaduras desligadas.
- Tamanhos: 11, 12, 13 e 16 px.
- Cifras e rótulos usam Iosevka.
- Símbolos de pauta usam Bravura por código SMuFL.

## Tokens principais

Consultar `src/ui/styles/tokens.css` para a fonte única de valores.
Os contextos claro, escuro e papel redefinem os mesmos nomes de variáveis.

## Cores dos graus

Usar uma função pura `ui/shared/degreeColors.ts`.
Cada nota por grau possui contorno, número dentro e, na tônica, anel duplo.
O texto interno é branco ou escuro conforme o maior contraste.

## Canais adicionais

| Informação | Cor | Canal adicional |
|---|---|---|
| Voz 1/2 | voice-1/2 | Haste para cima/baixo |
| Fora da escala | warn | Tracejado, acidente |
| Grau | viridis | Número e contorno |
| Seleção | accent-bg | Contorno |
| Opção ativa | accent | Sublinhado |
| Rótulo | derivada do texto | Texto e colchete |
