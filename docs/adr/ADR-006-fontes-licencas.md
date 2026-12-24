# ADR-006: Fontes e licenças

Status: proposta
Data: 2026-12-24

## Contexto

A interface usa Iosevka; a partitura usa Bravura pelo alphaTab. Tudo deve ir no build (PWA offline), sem carregar fontes de rede. O M5 exige fontes empacotadas e o spike S2 (fontes offline em cache) segue pendente.

## Opções

1. Empacotar Iosevka 400/500 e deixar a Bravura com o plugin do alphaTab; admitir Fira Code e Fantasque Sans Mono apenas como opções futuras.
2. Empacotar todas as variantes da Iosevka e as alternativas agora.
3. Adiar e usar fallback do sistema.

## Decisão (rumo escolhido; verificação pendente)

Opção 1. Empacotar apenas Iosevka regular (400) e medium (500) em woff2, com ligaduras desligadas. A Bravura vem do build do alphaTab. Confirmar as licenças SIL OFL da Iosevka e da Bravura nos repositórios oficiais antes de considerar o ADR verificado. Fira Code e Fantasque Sans Mono não fazem parte desta fase.

## Consequências

- Os arquivos em `public/fonts/` devem se limitar às variantes necessárias e ser referenciados com o caminho e a caixa corretos, prefixados pela base do build.
- O `@font-face` de Bravura em `tokens.css` que aponta para arquivo inexistente deve ser removido.
- As fontes Iosevka atuais ainda não carregam (URLs com caixa divergente e caminho absoluto); correção no item 11.2 do roadmap.
- S2 (funcionamento offline no PWA instalado) será verificado no M13.

## Verificação

Build sem requisições de rede para fontes; inspeção no navegador confirmando Iosevka e Bravura carregadas.
