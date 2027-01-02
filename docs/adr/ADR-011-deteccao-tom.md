# ADR-011: Detecção de tom e sugestões de composição

Status: aceita
Data: 2026-12-24 (detalhada e aceita em 2027-01-01)

## Contexto

O M12 prevê detecção de tom, acordes por compasso, próximos acordes e dificuldade, sempre como sugestão. O tom declarado em arquivo é pista, nunca verdade. As funções de partida estão em `docs/theory.md` §9.

Restrições: tudo em `src/core/theory/` (TypeScript puro, sem React, DOM, rede ou IndexedDB), sem dependência nova, com teste antes do código (ADR-001, ADR-013). O resultado é sempre uma **lista ordenada de sugestões**: nunca altera `Score`, `keyHint` nem a armadura declarada. Efetivar/descartar e prévias ficam na interface (itens 10.4 e 9.3); o núcleo só calcula as sugestões.

## Opções consideradas

1. Perfis de Krumhansl-Schmuckler (histograma ponderado por duração) e candidatos diatônicos/empréstimos para acordes, com pontuação e razão.
2. Biblioteca externa de análise harmônica: mais cobertura, mas dependência nova e critérios fora do nosso controle.

## Decisão

Opção 1, em `src/core/theory/` puro, sem dependência nova. As funções ficam em `composition.ts` ou em módulo próprio de sugestões (decisão de organização na implementação do item 3.7), sempre exportadas do núcleo de teoria e cobertas por testes com os vetores abaixo.

### 1. Detecção de tom (24 tonalidades)

- **Entrada:** notas (`pitch` MIDI e `duration` em ticks) de toda a peça, das duas vozes. Notas com `duration <= 0` são ignoradas. O histograma de classes de altura `H[pc]` (pc 0–11, C = 0) soma a duração de cada nota, independentemente de sobreposição (polifonia soma).
- **Peso d = 0:** se a soma das durações for zero (peça sem notas), devolve lista vazia — a interface mantém o tom atual/declarado.
- **Perfis:** Krumhansl-Kessler, na ordem dos semitons a partir da tônica:
  - maior (jônio): `[6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]`
  - menor (eólio): `[6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]`
- **Pontuação:** para cada uma das 24 tonalidades (12 tônicas × maior/menor), desloca-se o perfil de modo que o índice 0 caia na tônica (`P[(t+i) % 12] = perfil[i]`) e calcula-se a correlação de Pearson `r` entre `H` e `P`: `r = Σ(H[i]-H̄)(P[i]-P̄) / sqrt(Σ(H[i]-H̄)² · Σ(P[i]-P̄)²)`. Se o denominador for zero (histograma constante, inclusive os 12 pcs com o mesmo peso), `r = 0`.
- **Ordenação:** `score` decrescente; empate desfeito por tônica crescente (0..11) e, depois, maior antes de menor. `score` é o `r` bruto em `[-1, 1]`, sem arredondamento.
- **Escopo:** a detecção distingue apenas maior/menor natural (jônio/eólio). Modos gregos não são inferidos: são escolha do usuário em `keyHint.mode` (ADR-016). A sugestão detectada é o primeiro item da lista; a interface monta “detectado primeiro, depois relativo e vizinhos” sem gravar nada em `Score`.
- **Formato:** lista ordenada de `{ tonic, mode: "ionian" | "aeolian", score }` com as 24 tonalidades (ou as `N` primeiras, se a interface pedir um limite).

### 2. Chord per measure (acordes por compasso)

- **Entrada:** notas que **intersectam** o compasso (`início < fim do compasso` e `início + duração > início do compasso`), tônica e modo do tom de referência. O peso de cada nota é a duração do trecho **dentro** do compasso: `min(fimNota, fimCompasso) - max(inícioNota, inícioCompasso)` em ticks. `H[pc]` soma esses pesos; `W = Σ H[pc]`. Sem sobreposição (`W = 0`) → lista vazia.
- **Candidatos** (tuplas de classes de altura):
  1. **7 tríades diatônicas** do campo harmônico (raiz, terça e quinta pela escala) — origem `diatônico`;
  2. **7 tétrades diatônicas** (raiz, terça, quinta e sétima empilhadas na escala) — origem `tétrade`;
  3. **3 tríades de empréstimo modal** do modo paralelo (`borrowedChords`) — origem `empréstimo modal`.
  - Candidatos com o mesmo conjunto de classes de altura são deduplicados mantendo o primeiro na ordem acima.
  - **Cifra das tétrades:** sufixo por intervalos a partir da raiz: terça 4, quinta 7 e sétima 11 → `maj7`; terça 4, quinta 7 e sétima 10 → `7`; terça 3, quinta 6 e sétima 10 → `m7♭5`; terça 3, quinta 7 e sétima 10 → `m7`; terça 3, quinta 6 e sétima 9 → `°7`; fora dos modos diatônicos, notação sistemática por intervalos (`mMaj7`, `m7♯5`, `7♭5`, `♭♭7` etc.). Numeral romano: minúsculo para terça menor, `°` para quinta diminuta, `+` para quinta aumentada, `7` no fim da tétrade.
- **Pontuação:** `cobertura = Σ_{pc ∈ tons} H[pc] / W`; `fora = 1 - cobertura`; `score = cobertura - 0,5 × fora` (equivale a `1,5 × cobertura - 0,5`, em `[-0,5, 1]`). Candidatos com cobertura zero são descartados.
- **Ordenação:** `score` decrescente; empate pela ordem de geração (tríade antes de tétrade, grau menor antes de maior, diatônico antes de empréstimo).
- **Saída:** as `N` melhores (padrão `N = 3`), cada uma com `name`, `tones`, `numeral`, `family` (`diatonic` | `seventh` | `borrowed`), `score`, `coverage` e `reason`. `reason` é texto curto em português: `<origem> · cobre <N>%`, com origem `diatônico`, `tétrade diatônica` ou `empréstimo modal` e o percentual arredondado de `coverage`.
- A análise existente de 7.11 (`analyzeMeasure`) passa a usar esta pontuação ponderada por duração, mantendo o resumo de notas (pc, contagem, vozes, dentro/fora da escala) e o `chordIndex` como o índice no campo diatônico quando a melhor sugestão for diatônica (ou `null` se não houver).

### 3. Próximos acordes

- **Entrada:** tônica, modo e o acorde atual (grau diatônico ou acorde com raiz e tons). Se vier um acorde, resolve-se o grau pela raiz na escala; se a raiz não for diatônica (por exemplo, empréstimo), usa-se a tríade diatônica com maior número de classes de altura em comum; empate → menor grau (0..6).
- **Tabela de transições por grau atual** (`[grau seguinte, razão]`):

  | Grau atual | Candidatos |
  |---|---|
  | 0 (I) | 4 dominante · 5 relativo · 3 subdominante |
  | 1 (II) | 4 dominante · 0 resolução · 6 relativo |
  | 2 (III) | 5 relativo · 3 subdominante · 0 resolução |
  | 3 (IV) | 0 resolução · 4 dominante · 1 relativo |
  | 4 (V) | 0 resolução · 5 relativo · 3 subdominante |
  | 5 (VI) | 3 subdominante · 1 relativo · 0 resolução |
  | 6 (VII) | 0 resolução · 2 relativo · 4 dominante |

- **Pontuação:** primeiro candidato diatônico da tabela `1,0`, segundo `0,7`, terceiro `0,5`. Acrescentam-se as três tríades de empréstimo modal ainda não presentes, com `0,3` e razão `empréstimo modal`. O acorde atual é excluído (por cifra/conjunto de tons).
- **Função:** cada candidato diatônico recebe a função do grau de destino em `functions(mode)` (`T`, `S` ou `D`); nos modos sem função (gregos diferentes de jônio/eólio) e nos empréstimos, `null`.
- **Entrada inválida:** o grau numérico deve ser inteiro em `[0, 6]`; qualquer outro valor (inclusive fracionário, `NaN` ou infinito) devolve lista vazia — não há fallback silencioso para o grau I.
- **Saída:** lista ordenada por `score` decrescente (empate mantém a ordem de inserção), com `name`, `tones`, `reason`, `score` e `function`. Emitir até todas as sugestões (3 diatônicas + até 3 empréstimos); a interface decide quantas mostra.
- **Limite (`limit`):** parâmetro em `detectKeys` (padrão 24) e `chordSuggestions` (padrão 3); valores ≤ 0, fracionários (arredondados para baixo) ou não finitos resultam no piso não negativo — `limit = 0` devolve lista vazia.

### 4. Dificuldade por compasso

Mantém a fórmula já implementada no item 7.12 (`measureDifficulty` em `src/core/theory/composition.ts`):

- agrupa as notas por `start`; ignora notas sem corda/casa;
- `span`: maior diferença entre a maior e a menor casa pressionada (casa 0 não conta) num mesmo ataque;
- `jumps`: soma das distâncias entre a menor casa pressionada de ataques consecutivos que tenham casa pressionada;
- `stringChanges`: número de mudanças do conjunto de cordas atacadas entre ataques consecutivos;
- `score = 1,5 × span + 0,5 × jumps + 0,5 × stringChanges`; `level`: `Baixa` até 4,5, `Média` até 7, `Alta` acima de 7.

Pesos e limiares são iniciais e podem ser revistos com validação no uso real; qualquer mudança fica registrada nesta ADR e em `docs/fingering.md`.

### 5. Nota fora da escala

Mantém `noteScaleInfo`: `pc` não pertencente à escala do tom/modo atual gera aviso visual e a nota que o tom usa; nunca bloqueia edição, playback ou exportação.

### Efetivar e descartar (P2 / item 10.4)

- Efetivar um acorde grava a cifra (`Annotation` no compasso, no início do compasso) e um bloco de acompanhamento na voz 2, do tempo 1 ao fim do compasso, sem sobrescrever notas existentes, como operação pura e desfazível.
- Descartar não altera o `Score`.
- A voz exata do bloco, a figura e o detalhamento da polifonia (o que fazer quando a voz 2 já tem notas no compasso) ficam para a tarefa 10.4; a invariante desde já é: nenhuma nota existente é removida ou alterada. Se houver conflito na voz 2, a interface deve perguntar/avisar em vez de sobrescrever.

## Consequências

- As sugestões são sempre lista ordenada e nunca sobrescrevem `Score` nem a armadura declarada.
- Detecção de tom devolve 24 resultados; a interface usa o primeiro como sugestão detectada e não bloqueia a escolha do usuário.
- A análise de acordes passa a considerar duração e tétrades/empréstimos, alinhada a `analyzeMeasure`; os testes de 7.11 que dependiam só de contagem são ajustados ao novo critério sem enfraquecer os vetores de acorde.
- O tom declarado em arquivo continua sendo pista; a detecção é exibida como sugestão.
- MIDI continua sem corda/casa; a dificuldade só entra depois que a digitação sugerida/manual define posições.
- Sem dependência nova.

## Verificação

Testes antes do código em `tests/core/` (item 3.7), com vetores de `docs/theory.md` §9 e os casos abaixo. Fixtures são amostras, nunca especificação.

**Detecção de tom:**
- escala de Dó maior em durações iguais → primeira sugestão Dó jônio;
- escala natural de Lá isolada (mesmas classes de altura de Dó maior) → Dó jônio em primeiro e Lá eólio em segundo (a escala isolada é ambígua; sem ênfase de tônica, os perfis preferem o relativo maior);
- progressão Dó–Fá–Sol–Dó (tríades, durações iguais) → primeira Dó jônio;
- Lá menor `Am–Dm–Em–Am` → primeira Lá eólio;
- os 12 pcs com o mesmo peso → todos os `score` iguais a 0 e empate resolvido por Dó jônio;
- sem notas (ou duração zero) → lista vazia; `limit` 0, negativo ou não finito → lista vazia; fracionário arredonda para baixo;
- não muta a entrada e não toca em `keyHint`.

**Acordes por compasso:**
- Dó, Mi, Sol iguais em Dó jônio → `C` (score 1, origem diatônica);
- Ré, Fá, Lá → `Dm`;
- Lá, Dó, Mi, Sol → `Am7` (cobertura 1, origem tétrade);
- Dó, Mi, Sol, Si♭ → `C` antes de `Cmaj7` (empate 0,625 resolvido pela ordem de geração);
- Fá♯ sozinho em Dó jônio → lista vazia (nenhum candidato cobre);
- Fá♭, Láb, Mi♭ em Dó jônio → `A♭` com origem empréstimo modal;
- nota sustentada atravessando a barra de compasso conta só o trecho dentro do compasso;
- compasso sem notas → lista vazia; limite `N` respeitado.

**Próximos acordes:**
- Dó jônio a partir de Sol (grau 4) → primeiro Dó (`resolução`, score 1, função `T`), depois `Em` (`relativo`, 0,7), `F` (`subdominante`, 0,5), depois empréstimos `Fm`, `Ab`, `Bb` (0,3, função `null`);
- Lá eólio a partir de Mi (grau 4) → primeiro `Am` (`resolução`);
- acorde atual nunca aparece entre os candidatos;
- acorde de raiz não diatônica cai na tríade diatônica de maior interseção de tons (empate → menor grau);
- grau numérico fora de `[0, 6]` (inclusive fracionário, `NaN` ou infinito) → lista vazia;
- modo grego mantém razões e scores, com `function: null`.

**Dificuldade e nota fora da escala:** cobertos pelos testes existentes de `measureDifficulty` e `noteScaleInfo` (item 7.12), mantidos sem alteração.
