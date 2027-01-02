# Especificação da interface

Consolida as decisões dos esboços. Se algo não estiver aqui, **não invente**: registre em `docs/roadmap.md` (Pendências) e pergunte.

Referências: `docs/design-system.md` (cores, fontes, glifos), `docs/theory.md` (cálculos), `docs/domain-model.md` (dados).

## 1. Princípios

1. Interface densa e discreta. Botões grandes são evitados.
2. **Grupos de opção única** (ex.: sistema do braço, exibição, voz, fundo da partitura) são texto pequeno (cerca de 11 px) com a opção ativa **sublinhada** (2 px). Opções inativas ficam um pouco mais discretas.
3. **Pastilhas (chips) permanecem** para: tons sugeridos, acordes do campo harmônico e itens equivalentes.
4. Ações pontuais (efetivar, descartar, tocar, oitava, quebra de linha, rótulo) são ícones, sem caixa.
5. Informação nunca depende só de cor (ver design system).
6. Dicas aparecem ao passar o cursor (no celular, ao tocar). Elas podem conter diagramas e ícones clicáveis.
7. No desktop, ícones pequenos (cerca de 16 px). No **celular**, alvos de 44 px ou mais.
8. Atalhos vêm de **um único registro** (`shortcuts.ts`); a ajuda lê dele.

## 2. Estrutura geral (comum aos dois modos)

Barra superior, da esquerda para a direita:
- Ícone de teclado: abre a lista de atalhos do modo atual (dica ao passar o cursor).
- Alternância **Teoria | Composição**.
- Título (nome do arquivo na composição; "Bancada harmônica" na teoria).
- Só na teoria: ícone "levar tom, modo e escala para a composição".
- Ícone de paleta (canto superior direito): menu com **Tema** (claro, escuro) e **Esquema de cores** (Viridis; alto contraste e daltonismo aparecem desabilitados como "futuro").

O fundo da partitura tem seu próprio interruptor no cartão da partitura (seção 5.4), separado do menu de tema.

## 3. Componentes compartilhados (`ui/shared`)

| Componente | Comportamento |
|---|---|
| `OptionGroup` | Texto inline com a opção ativa sublinhada. Props: `options`, `value`, `onChange`, `label?`. |
| `Chip` | Pastilha com fundo; estado ativo muda fundo e texto. |
| `Switch` | `<input type="checkbox" role="switch">` pequeno (22×12 px), com rótulos laterais; o lado ativo fica em destaque. |
| `IconButton` | Ícone sem caixa, com `aria-label` e dica. |
| `Tooltip` | Conteúdo livre; permanece aberta se o cursor entrar nela; fecha com pequeno atraso. |
| `ChordDiagram` | Diagrama de acorde (6 cordas, 4 casas visíveis, número da casa inicial quando maior que 1, × e ○ acima). Aceita notas isoladas (só um ponto). Opcionalmente exibe ícones efetivar e descartar. |
| `KeySignature` | Mini pauta com sustenidos ou bemóis na ordem correta (até 7). |
| `MusicGlyph` | Desenha símbolos de pauta com a Bravura por código SMuFL. |

## 4. Modo teoria

Três colunas (170 px, flexível, 170 px) e, abaixo, o braço em largura total.

### 4.1 Coluna esquerda
1. **Tom e modo:** campo de texto livre (ex.: "Ré dórico"; aceita os sete modos gregos e maior/menor), seletor de modo e, abaixo, a armadura com texto ("1 sustenido (F♯)", etc.) e o resumo do modo.
2. **Escala:** notas na horizontal com **arcos**: acima da linha, tom; abaixo, semitom. Cabe na barra lateral (fonte 11 px). Ícone `?` explica os arcos. Ícone de tocar.
3. **Comparar modos:** mesma tônica, dois modos, em duas linhas de sete células. Notas que diferem ficam destacadas. Seletor do modo de comparação (padrão Jônio).

### 4.2 Coluna central
1. **Círculo** (maior que na composição) com as três vistas `quintas · tonal · acordes` no canto superior direito.
   - *Quintas:* anel externo com tons maiores, anel interno com menores. Os acordes do campo harmônico aparecem marcados com seus graus (I, ii°, III…); a tônica em destaque; o acorde selecionado desenha seu triângulo. Clicar numa tonalidade troca o tom (externo: maior; interno: menor natural). Dica: nome, armadura e resumo.
   - *Tonal:* 12 notas em ordem cromática (cada passo vale 1 semitom). A escala vira um polígono: linha cheia entre notas a um tom, tracejada entre notas a um semitom. Clicar numa nota troca a tônica e mantém o modo. Dica: nota, semitons até a tônica e nome do intervalo.
   - *Acordes:* mapa circular dos acordes do campo harmônico, do empréstimo modal e dos dominantes secundários, com filtros `todos · campo · empréstimo · dominantes`. Preenchido indica campo; tracejado, empréstimo; seta, dominante secundário. Clicar num acorde o seleciona no campo harmônico e no braço.
2. **Campo harmônico:** sete células com grau, cifra e função (T, S, D). Funções existem só para maior e menor natural; nos outros modos aparece "·" e uma nota explicativa. Clicar seleciona o acorde (clicar de novo limpa).
3. Abaixo do campo, **sempre visíveis**, em duas colunas e com fonte menor: **Dominantes secundários** (ex.: `B7→Em`) e **Empréstimo modal** (do modo paralelo; chips com cifra e grau).

### 4.3 Coluna direita
1. **Acorde selecionado:** cifra, grau, função, notas e graus da escala; ícone de tocar.
2. **Formas no braço:** primeira linha `afinação: <dropdown>` (padrão, Drop D, DADGAD; personalizada vem do painel de afinação). Em seguida os diagramas das formas móveis (E, A e D; diminuto tem uma). **As formas se adaptam à afinação escolhida.**

### 4.4 Braço (largura total, uma linha de controles)
Linha de controles, em texto sublinhado e fonte pequena:
`sistema: todas · CAGED · 3 por corda · pentatônica` · posições (aparecem só quando fazem sentido: CAGED C A G E D; 3 por corda 1–7; pentatônica 1–5) · `exibir: escala · tríade · fundamental` · `rótulo: grau · nota` · ícone de celular (à direita).

Regras do desenho:
- Região relevante do braço **realçada** e casas numeradas, com as casas da região em destaque.
- Notas coloridas por grau (viridis por tema), **com contorno**, **número do grau dentro** (ou nome da nota) e **anel duplo na tônica**.
- Legenda dos graus e do anel na linha de rodapé.
- **Visão de celular** (ícone): mostra só as casas relevantes, com numeração, em largura estreita.

## 5. Modo composição

Três colunas (170 px, flexível, 170 px) e, abaixo, uma faixa com o braço sincronizado.

### 5.1 Coluna esquerda (harmonia e visão geral)
1. **Visão geral:** compassos, fórmula de compasso, andamento e `Afinação: <predefinição> · capo N` (clicável: abre o painel de afinação com predefinições, nota de cada corda e capo).
2. **Tom:** chips com tons sugeridos (detectado primeiro, depois relativo e vizinhos; sem notas na faixa, tom atual e vizinhos). **Dica** ao passar o cursor: armadura (mini pauta + texto) e comentário sobre o caráter do tom (a razão `tom detectado` indica a sugestão). Ao final, campo editável com `...`; ao digitar (aceita modos gregos) a dica mostra a armadura. Tom é sugestão, nunca verdade: a detecção não altera a armadura declarada nem o `keyHint` até o clique no chip.
3. **Círculo** (150 px), com as vistas `quintas · tonal · acordes` e um ícone de ramificação para "próximos acordes". Estados, por prioridade:

   | Prioridade | Estado | O que mostra |
   |---|---|---|
   | 1 | Progressão selecionada | Acordes numerados na ordem, com setas |
   | 2 | Acorde do campo selecionado | Triângulo e notas do acorde |
   | 3 | Próximos acordes (ícone ativo, um compasso selecionado) | Acorde de origem e candidatos, com setas tracejadas |
   | 4 | Compasso ou compassos selecionados | Triângulo do acorde, notas das vozes 1 e 2 (tamanho = frequência), nota fora da escala marcada |
   | 5 | Nada selecionado | O tom (área ou polígono da escala) |

   Não há estado de "peça inteira". Abaixo do círculo, nos estados de compasso selecionado e próximos acordes, aparece a lista ordenada de sugestões: cifra, grau/família (no compasso) ou razão (nos próximos), pontuação e função (`T`/`S`/`D` ou `—`).
4. **Escala:** arcos de tom e semitom, como na teoria.
5. **Campo harmônico:** chips de acorde. A dica mostra o `ChordDiagram` com ícones efetivar e descartar. Abaixo, **Progressões** com um ícone de tocar ao lado de cada uma; clicar na progressão a mostra no círculo.

### 5.2 Coluna central (partitura)
1. **Barra de mídia**, centralizada acima da partitura: voltar ao início, tocar/pausar (**Espaço**) e `voz: 1 · 2 · ambas`. Com compassos selecionados, toca só eles; sem seleção, toca tudo. A voz escolhida limita o que toca; a outra fica esmaecida.
2. **Faixa de seleção:** texto "Seleção: compasso 2" e, à direita, ícones: subir oitava, descer oitava, quebra de linha, rótulo. Ficam inativos sem seleção. O ícone de rótulo abre um campo de texto livre.
3. **Rótulos:** colchete fino acima dos compassos do trecho, com o texto no início. Cor derivada do texto; mesmo texto, mesma cor. Clicar no rótulo seleciona seus compassos (e os de mesmo nome, com Shift ou opção própria). No máximo dois níveis. Faixa de estrutura opcional acima da partitura, com a peça em blocos proporcionais. Nada de arcos (confundem com ligaduras).
4. **Fundo da partitura:** `fundo: claro · papel · escuro`, só no cartão da partitura. Padrão por tema: claro no tema claro; papel (`--paper`) no tema escuro. Escolha manual persiste e deixa de acompanhar o tema.
5. Conteúdo: clave de sol com "8" abaixo (violão), armadura na pauta, fórmula de compasso, "TAB" na tablatura (sem armadura). Cifras e rótulos acima da pauta.
6. **Duas vozes:** voz 1 com hastes para cima e cor 1; voz 2 com hastes para baixo e cor 2; números da tab na cor da voz. Nota **fora da escala**: contorno diferente (tracejado), cor de alerta e **bequadro/acidente**; nunca só cor.
7. **Modos de interação:** `modo: seleção · edição` (grupo de opção única; **seleção** é o padrão). No modo de seleção, clicar num compasso o seleciona (clicar de novo limpa); `Shift+clique` alterna compassos na seleção; `Esc` limpa. As ações do modo de seleção são globais para os compassos selecionados — subir/descer oitava (`Ctrl+↑`/`Ctrl+↓` e botões da faixa de seleção) transpõe todas as notas desses compassos, adaptando as posições manuais. No modo de edição, a seleção de compassos é limpa; clicar numa nota escolhe aquela nota individualmente (altura, corda, figura/duração, apagar), e clicar na pauta ou na linha de uma corda da tablatura inicia a entrada de nota naquele tempo/corda (campo de casa sobre a corda, `Enter` confirma, `Esc` cancela) — nunca seleciona o compasso inteiro.
8. **Entrada de notas:** no modo de edição, clicar na pauta escolhe a altura pelo y ou digitar o número da casa sobre a linha da corda na tablatura escolhe corda, casa e altura. Os controles `voz da nota` (1/2) e `figura da entrada` valem para as próximas notas; a nota criada sem posição deixa a sugestão escolher corda/casa, e a criada pela tablatura grava posição manual. Os dois meios coexistem.
9. **Quebra de linha:** marcador `↵` no fim do compasso. Só exibição; não é exportada.
10. **Seleção:** usa `selection-bg` e `selection-border`, só na linha clicada da pauta/tablatura; a nota escolhida para edição individual tem contorno tracejado (`scorePicked`). O texto da partitura não é selecionável nativamente (nem com `Shift+clique`/arrasto): `user-select: none` e `pointerdown`/`mousedown`/`selectstart` contidos no host.
11. **Reprodução:** durante a execução, o compasso ativo recebe `playing-bg` e `playing-border` (borda superior mais espessa), distintos da seleção, só na linha da pauta; cada nota ativa — cabeça na pauta e número na tablatura — ganha um anel ao redor. O destaque some ao pausar ou parar; não há linha vertical de progresso.
12. **Voltar às sugestões:** ação explícita do usuário sobre a tablatura (botão ou item de menu de contexto), nunca automática. Limpa todas as posições manuais e deixa o algoritmo sugerir tudo de novo, com desfazer. Trocar afinação/capo não oferece “manter casas”.
13. **Nota fora da tablatura:** quando afinação/capo tornam a nota inalcançável, ela continua na pauta e fica sem posição na tablatura. A cabeça da nota na pauta recebe **anel em volta + cor de alerta** (`warn`), e a interface mostra aviso textual. A nota **não soa no playback**; o MusicXML continua exportando a nota na pauta para o MuseScore lidar com ela.

### 5.3 Coluna direita (nota e compasso)
Fica ativa quando há seleção; sem ela, aparece esmaecida.
1. **Nota selecionada:** nome, corda e casa; aviso "fora da escala" com a explicação ("o tom usa Fá♯"); se não houver posição possível na tablatura, aviso "fora da tablatura".
2. **Alternativas de digitação:** `ChordDiagram` de nota única (para uma nota) e de acorde completo (para um acorde), cada um com ícones efetivar e descartar. Atalhos: `Enter` e `Esc`.
3. **Acorde do compasso:** alternativas de forma.
4. **Dificuldade** do compasso (span, saltos).

### 5.4 Faixa do braço
Região de casas realçada, com numeração, sincronizada com a seleção.

### 5.5 Sugestões
- Passar o cursor sobre tom ou acorde mostra a dica (seção 5.1).
- Clicar toca a prévia no compasso (com notas fantasmas na partitura). `Enter` efetiva; `Esc` descarta. Efetivar um acorde grava a cifra (`Annotation`) e um bloco de acompanhamento na voz 2, do tempo 1 até o fim do compasso, sem sobrescrever notas existentes; é desfazível. Descartar não altera o modelo.

## 6. Atalhos

| Atalho | Ação | Modo |
|---|---|---|
| `Espaço` | Tocar ou pausar | Composição (e ouvir na teoria) |
| `1` / `2` | Voz ativa | Composição |
| `←` `→` | Mover nota (composição); trocar posição no braço (teoria) | Ambos |
| `↑` `↓` | Trocar corda | Composição |
| `Ctrl+↑` / `Ctrl+↓` | Subir ou descer uma oitava: da nota escolhida (edição) ou de todas as notas dos compassos selecionados (seleção) | Composição |
| `Ctrl+Enter` | Quebra de linha após o compasso | Composição |
| `R` | Rótulo do compasso | Composição |
| `Shift+clique` | Alternar compasso na seleção (modo de seleção) | Composição |
| `Enter` / `Esc` | Efetivar / descartar sugestão; `Esc` também limpa a seleção | Composição |
| `1`–`7` | Selecionar acorde do campo | Teoria |
| `Esc` | Limpar acorde | Teoria |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Desfazer e refazer | Composição |

## 7. Celular

- Mesmas seções, em gavetas ou abas inferiores (a definir no M13).
- Alvos de toque de 44 px ou mais **somente** aqui.
- O braço usa a visão "só casas relevantes".
- Dicas abrem ao tocar.

## 8. Checklists de aceite manual

**Teoria (M7):** trocar tom pelo círculo e pelo campo de texto; trocar modo; alternar quintas/tonal/acordes e ver os estados; selecionar acorde (círculo, campo, braço e formas mudam juntos); ver as duas colunas de dominantes e empréstimo sem clicar; trocar afinação e ver formas e braço mudarem; cada sistema do braço com suas posições; visão de celular; os dois temas.

**Composição (M11):** os cinco estados do círculo; dicas de tom e acorde; selecionar um e vários compassos no modo de seleção e aplicar oitava global; alternar para o modo de edição, escolher nota individual e alterar figura/altura, e entrar nota pela pauta e pela corda da tablatura sem selecionar o compasso; nenhuma seleção nativa de texto ao selecionar vários compassos; tocar seleção e tocar só uma voz; oitava, quebra de linha e rótulo (colchete e cor); os três fundos da partitura e o padrão por tema; nota fora da escala distinguível sem cor; compasso em execução e notas ativas com destaque próprio, sem linha vertical; trocar afinação/capo preserva alturas, adapta posições e sinaliza nota fora da tablatura (anel + cor, silêncio no playback); “voltar às sugestões” limpa as posições manuais com desfazer.
