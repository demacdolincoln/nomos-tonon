# Design system

Fonte única de cores, tipografia e glifos. Os valores vivem em `src/ui/styles/tokens.css`. **Componentes não usam cores hexadecimais**: só variáveis de `tokens.css` (exceção: o gerador de cores de grau, abaixo).

## 1. Princípios

- Base de cor derivada do **viridis** (azul, índigo e verde-azulado). Fundos são versões muito dessaturadas dessa família.
- **Vozes:** roxo (voz 1) e verde (voz 2), derivados do viridis, com luminância ajustada em cada fundo (claro, papel, escuro) para contraste e distinção também sob daltonismo.
- Tema escuro **sem preto puro**: fundo azul-arroxeado acinzentado; camadas por luminosidade, não por sombra.
- Três "fundos" de contexto: **claro**, **escuro** e **papel** (envelhecido). O papel serve à partitura.
- **Cor nunca é a única informação** (seção 5).
- Contraste: texto ≥ 4,5:1; elementos gráficos ≥ 3:1 (ou reforçados por contorno).

## 2. Tokens

| Token | Claro | Escuro | Papel |
|---|---|---|---|
| `--color-page` | `#F4F5FA` | `#1B1C2B` | — |
| `--color-surface` | `#FFFFFF` | `#242638` | `#E9DDBF` |
| `--color-surface-alt` | `#E9EBF5` | `#2E3147` | `#E0D4B2` |
| `--color-text` | `#1B1D33` | `#E9EAF2` | `#2B2118` |
| `--color-text-2` | `#4A4E6E` | `#B4B8CF` | `#5A4A36` |
| `--color-text-muted` | `#666B8C` | `#9498B4` | `#6B5A44` |
| `--color-accent` | `#31688E` | `#6FB8D6` | `#245377` |
| `--color-accent-bg` | `#DDE3F3` | `#34406A` | `#D6C9A5` |
| `--color-selection-bg` (seleção) | `#C5D5F0` | `#3D4D7A` | `#B6C5E0` |
| `--color-selection-border` | `#1F4E8C` | `#9CC4FF` | `#1F4A78` |
| `--color-playing-bg` (reprodução) | `#F7E2A8` | `#4A3916` | `#E8CD80` |
| `--color-playing-border` | `#946200` | `#F2C14E` | `#7A4E00` |
| `--color-accent-fill` | `#31688E` | `#6FB8D6` | `#245377` |
| `--color-on-accent` | `#FFFFFF` | `#14152A` | `#FFFFFF` |
| `--color-border` | `#D5D8E6` | `#3A3E5A` | `#CFC2A0` |
| `--color-border-strong` | `#B9BDD3` | `#4D5275` | `#B3A583` |
| `--color-border-staff` | `#8E93B0` | `#6C7298` | `#7A6A52` |
| `--color-warn` (alerta: fora da escala / fora da tablatura) | `#C2410C` | `#FF8A4C` | `#A63A00` |
| `--color-warn-bg` | `#FBE4DA` | `#4A2A1E` | `#EFCFB8` |
| `--color-success` | `#1A7A4C` | `#6ECE58` | `#2F6B33` |
| `--color-voice-1` | `#512B8A` | `#D0BCFF` | `#4A2878` |
| `--color-voice-2` | `#20804F` | `#6ECE58` | `#266845` |

Contrastes verificados (WCAG): texto principal 15,2 / 14,0 / 11,7; secundário 7,4 / 8,6 / 6,3; discreto 4,8 / 5,9 / 4,9; acento 5,5 / 7,6 / 6,0; vozes ≥ 4,9; distância entre as duas vozes ≥ 36 (ΔE CIE76) mesmo sob protanopia, deuteranopia e tritanopia. Seleção e reprodução foram verificadas à parte: bordas ≥ 6,7:1 (seleção) e ≥ 5,2:1 (reprodução) contra o fundo; preenchimentos distintos do fundo (ΔE ≥ 21 na seleção e ≥ 26 na reprodução); seleção × reprodução com ΔE ≥ 77 nas bordas; vozes sobre os preenchimentos ≥ 3,3:1.

**Aplicação:** `data-theme="light|dark"` na raiz do app; `data-score-bg="light|paper|dark"` no cartão da partitura (redefine os mesmos tokens localmente). Sem `data-theme`, segue `prefers-color-scheme`.

## 3. Cores dos graus da escala

Sete amostras do mapa viridis, **aparadas nas pontas por tema** (as pontas perdem contraste):

- Claro e papel: faixa `t ∈ [0, 0,85]`.
- Escuro: faixa `t ∈ [0,12, 1,0]`.
- Pontos-chave do viridis (interpolação linear em RGB): `#440154 #482878 #3e4989 #31688e #26828e #1f9e89 #35b779 #6ece58 #b5de2b #fde725`.
- Grau *i* (0 a 6) usa `t = a + (b − a) · i / 6`.
- A cor sozinha é insuficiente (graus vizinhos ficam com ΔE entre 11 e 15 sob daltonismo). Por isso **toda nota colorida por grau** tem:
  1. contorno fino na cor do texto;
  2. o **número do grau** (ou o nome da nota) dentro;
  3. texto interno **branco ou escuro**, escolhido pelo maior contraste com o preenchimento (≥ 4,5:1 em todos os casos verificados);
  4. **anel duplo** na tônica.

Implementar em `ui/shared/degreeColors.ts` (função pura, testada).

## 4. Tipografia

- **Fonte da interface:** Iosevka (padrão). Opções nas configurações: Fira Code e Fantasque Sans Mono. Todas com licença livre (SIL OFL; confirmar nos repositórios antes de empacotar). Empacotar apenas **woff2**, no build, sem carregar nada de rede (PWA offline).
- **Ligaduras desligadas** por padrão (`font-feature-settings: "liga" 0, "calt" 0`).
- Verificado: Iosevka (padrão e Nerd Font) contém `♯ ♭ ♮ °`. **Não** contém a clave de sol (U+1D11E) nem outros símbolos musicais.
- Tamanhos: 11 px (secundário, rótulos), 12 px (corpo), 13 px (destaque), 16 px (acorde selecionado). Pesos: 400 e 500.
- **Cifras e rótulos são texto** (`F♯m`, `B♭`, `Am7`, `F♯°`) na fonte da interface. Mantêm alinhamento em células monoespaçadas.

## 5. Glifos musicais

- **Na partitura e na tablatura:** tudo é desenhado pelo alphaTab com a **Bravura** (padrão SMuFL). Não há configuração a fazer para os símbolos; só empacotar os arquivos e apontar o diretório de fontes do alphaTab (ver ADR-008).
- **Na interface, fora da partitura**, símbolos de pauta (clave, armadura, acidente ao lado de nota) usam a mesma Bravura por código SMuFL: clave de sol `U+E050`, clave de sol com 8 abaixo `U+E052`, bemol `U+E260`, bequadro `U+E261`, sustenido `U+E262`. Componente `MusicGlyph`.
- Regra de ouro: **texto de cifra = Iosevka; símbolo de pauta = Bravura.**

## 6. Regras de "cor não é a única informação"

| Informação | Cor | Canal adicional |
|---|---|---|
| Voz 1 e voz 2 | `voice-1`, `voice-2` | Direção da haste (cima e baixo); rótulo "Voz 1/2" |
| Nota fora da escala | `warn` | Contorno tracejado e bequadro/acidente |
| Nota fora da tablatura | `warn` | Anel em volta da cabeça + nota colorida na pauta; aviso textual; silêncio no playback |
| Grau da escala | Viridis | Número dentro, contorno, anel duplo na tônica |
| Seção (rótulo) | Cor derivada do texto | Colchete, texto do rótulo e bloco da faixa de estrutura |
| Seleção | `selection-bg` + `selection-border` | Retângulo/contorno sobre o elemento selecionado (compasso, batida/pausa ou nota); nota escolhida para edição com contorno tracejado |
| Reprodução | `playing-bg` + `playing-border` | Compasso em execução com borda superior mais espessa; cada nota ativa (cabeça na pauta e número na tablatura) com anel ao redor |
| Opção ativa | `accent` | Sublinhado |

## 7. Geometria e movimento

- Raios: 6 px (chips), 8 px (campos), 12 px (cartões).
- Bordas de 0,5 px. Sem sombras.
- Animações curtas (≤ 150 ms) e desligadas com `prefers-reduced-motion`.
- Alvos de toque de 44 px apenas na interface de celular.

## 8. Teste automático de contraste

`tests/ui/contrast.test.ts` lê `tokens.css` e verifica:
- texto, texto secundário e discreto sobre `page`/`surface`/`surface-alt`: ≥ 4,5:1 nos três contextos;
- `accent` sobre `surface` e sobre `accent-bg`: ≥ 4,5:1;
- `voice-1`, `voice-2`, `warn` sobre `surface`: ≥ 3:1;
- texto interno das notas de grau sobre cada cor de grau: ≥ 4,5:1.

## 9. Futuro

Esquemas de cor alternativos (alto contraste, daltonismo) entram como novos blocos de tokens, sem mudar componentes. Navegação só por teclado e leitor de tela ficam para uma versão posterior.
