# ADR-006: Fontes e licenças

Status: aceita (verificação S2 pendente)
Data: 2026-12-24
Atualizada: 2026-12-30 (verificação do item 11.2)

## Contexto

A interface usa Iosevka; a partitura usa Bravura pelo alphaTab. Tudo deve ir no build (PWA offline), sem carregar fontes de rede. O M5 exige fontes empacotadas e o spike S2 (fontes offline em cache) segue pendente.

## Opções

1. Empacotar Iosevka 400/500 e deixar a Bravura com o plugin do alphaTab; admitir Fira Code e Fantasque Sans Mono apenas como opções futuras.
2. Empacotar todas as variantes da Iosevka e as alternativas agora.
3. Adiar e usar fallback do sistema.

## Decisão

Opção 1. Empacotar apenas Iosevka regular (400) e medium (500) em woff2, com ligaduras desligadas. A Bravura vem do build do alphaTab. Fira Code e Fantasque Sans Mono não fazem parte desta fase.

## Licenças (confirmadas em 2026-12-25)

- **Iosevka** — SIL OFL 1.1, © 2015–2026 Renzhi Li (Belleve Invis); texto em `LICENSE.md` do repositório `be5invis/Iosevka`. Nenhum *Reserved Font Name* é declarado, então o subconjunto de glifos usado aqui pode manter o nome. O texto da licença e o aviso de copyright acompanham os arquivos em `public/fonts/LICENSE-Iosevka.md` (a OFL exige que cada cópia redistribuída os inclua) e vão para `dist/fonts/`.
- **Bravura** — SIL OFL 1.1, © 2015 Steinberg Media Technologies GmbH, com *Reserved Font Name* "Bravura". Não é empacotada por este projeto: vem sem modificação do pacote do alphaTab em `dist/font/`, junto de `Bravura-OFL.txt`.

## Consequências

- `public/fonts/` contém só `iosevka-regular.woff2` (400), `iosevka-medium.woff2` (500) e a licença. Os arquivos são subconjuntos da Iosevka (~335 glifos, incluindo `♯ ♭ ♮ °` e português); **não contêm `↵`** (U+21B5, marcador de quebra de linha do item 7.8), que cairá na fonte de reserva a menos que seja incluído.
- `tokens.css` referencia `/fonts/iosevka-*.woff2` com a mesma caixa dos arquivos. O Vite acrescenta a base do build (`/nomos-tonon/`) a essas URLs; um teste (`tests/build/fonts.test.ts`) impede divergência de caixa, arquivo ausente, peso extra ou o retorno do `@font-face` de Bravura.
- Bravura não é declarada em `tokens.css`; o alphaTab a carrega (ADR-008). O token `--font-music` continua definido, mas sem uso no código; ele passará a valer quando o `MusicGlyph` (11.3) existir e precisar de uma fonte própria.
- S2 (funcionamento offline no PWA instalado) será verificado no M13 (itens 13.1/13.2).

## Verificação

Feito: `npm run build` sem avisos de fonte; CSS gerado com `url(/nomos-tonon/fonts/iosevka-regular.woff2)` e `...medium...`; `dist/fonts/` com apenas os dois woff2 e a licença; teste automatizado. 2026-12-30: build servido sob `/nomos-tonon/` e aberto no Chromium; os dois woff2 locais retornam 200, `document.fonts` carrega Iosevka 400 e 500 e a interface computa `Iosevka` como fonte, sem requisição de fonte externa. Pendente: S2 offline (M13).
