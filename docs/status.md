# Status

**Marco ativo:** M0 — Base do projeto
**Última atualização:** 2026-12-21

## Feito

- Documentação v2 incorporada ao repositório.
- M0: projeto React + TypeScript + Vite, `npm run check` e lint de pureza do núcleo (`npm install`, `npm run dev`).

## Em andamento

- Modo Teoria essencial (parte de M6 e M7). Círculo quintas/tonal feito. Formas, CAGED e 3 por corda feitos. Layout em três colunas do esboço, arcos, comparação, dominantes e empréstimo feitos. Faltam: visão de celular e áudio. Campo de texto de tom, caráter, marcações do braço e correção do círculo feitos. Mini pauta, seletor de tema e visão de celular feitos. A preferência de tema usa localStorage (o plano previa IndexedDB). Áudio da escala e do acorde feito (ADR-009). Vista de acordes no círculo (campo, empréstimo, dominantes); escuta aprovada pelo usuário.
- M1 a M4 foram adiados a pedido; ADR-013 segue como proposta.

## Próximo passo exato

- M3: digitação sugerida e visualização em tablatura feitas (sem ritmo, sem edição, sem salvar). Avaliar a digitação tocando. M4: exportação MusicXML feita; falta conferir no MuseScore 4 e Mobile. Correção de corda por nota feita (parte do M10; salvar no navegador é opcional (ADR-015)). MuseScore: figuras, tempos e alturas conferidos pelo usuário; instrumento corrigido para violão clássico. Ritmo (figuras, barras e pausas) desenhado sob a tablatura; quiálteras não tratadas. Andamento e seleção de vários compassos feitos; baixos podem ser adicionados e removidos (direção A). Corrigidos: faixas sem duração, separação de vozes e oitava inicial.
- Teste local com o MIDI do usuário (An Dro): 561 notas, 48 compassos, uma voz, sem avisos. O arquivo não está no repositório.

## Decisões recentes

- Teoria precede o editor de composição.
- `Score` e `ViewState` serão separados.
- Afinação é sempre parâmetro.
- O estado atual é documentado antes do M0.

## Pendências abertas

- Ver a lista P1–P9 em `docs/roadmap.md`.

## Verificações manuais

- MusicXML lido pelo music21: 48 compassos completos, 561 notas por pauta. MuseScore ainda não testado.

Nenhuma realizada nesta fase.
