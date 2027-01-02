# Teoria: algoritmos e vetores de teste

Especificação de `src/core/theory/`. Tudo é função pura, sem React e sem acesso a rede. **Afinação é sempre parâmetro.** Cada função nasce com teste (`tests/core/theory/`) usando os vetores abaixo.

Convenções: classe de altura (pc) é um inteiro de 0 a 11 (C = 0). Altura MIDI: C4 = 60. Nomes de nota no código em inglês; textos da interface em português.

## 1. Modos e escala

```ts
const MAJOR = [0,2,4,5,7,9,11];
const MODES = {
  ionian:     [0,2,4,5,7,9,11],
  dorian:     [0,2,3,5,7,9,10],
  phrygian:   [0,1,3,5,7,8,10],
  lydian:     [0,2,4,6,7,9,11],
  mixolydian: [0,2,4,5,7,9,10],
  aeolian:    [0,2,3,5,7,8,10],
  locrian:    [0,1,3,5,6,8,10],
};
// índice do modo k (0 a 6): o modo começa no grau k+1 do maior "pai"
parentMajorPc = (tonic - MAJOR[k] + 12) % 12
scale = intervals.map(i => (tonic + i) % 12)
```

Passos entre notas vizinhas: `intervals[i+1] - intervals[i]` (e `12 - intervals[6]` para fechar a oitava). Passo 2 = tom; passo 1 = semitom.

**Vetores:**
- Mi eólio: `[4,6,7,9,11,0,2]` (E F♯ G A B C D). Passos: T S T T S T T.
- Ré dórico: `[2,4,5,7,9,11,0]`.

## 2. Grafia (♯ ou ♭) — regra simplificada

```
pidx = (parentMajorPc * 7) % 12        // posição do maior pai no círculo de quintas
usar bemóis  se pidx >= 7              // Db, Ab, Eb, Bb, F... (F maior: pidx = 11)
usar sustenidos caso contrário         // inclui F♯ (pidx = 6)
nomes sustenidos: C C♯ D D♯ E F F♯ G G♯ A A♯ B
nomes bemóis:     C D♭ D E♭ E F G♭ G A♭ A B♭ B
```

Limitação conhecida: não trata enarmonias raras (E♯, B♯, dobrados). P5 decidida: grafia enarmônica completa por tom, aceitando acidentes dobrados quando a grafia teórica exigir; implementação pendente (roadmap 3.6).

**Vetores:** Mi eólio → sustenidos (pai = Sol, pidx 1). Fá jônio → bemóis (pidx 11). Ré♭ jônio → bemóis (pidx 7).

## 3. Armadura

`n = pidx <= 6 ? pidx : pidx - 12` (positivo = sustenidos, negativo = bemóis).
Ordem dos sustenidos: F C G D A E B. Ordem dos bemóis: B E A D G C F.

**Vetores:** Mi eólio → `n = 1` (F♯). Fá jônio → `n = -1` (B♭). Dó jônio → `n = 0`. Ré jônio → `n = 2`.

## 4. Acordes diatônicos

Para cada grau `i` (0 a 6): raiz `r = scale[i]`, terça `scale[(i+2)%7]`, quinta `scale[(i+4)%7]`.

```
t3 = (terça - r + 12) % 12 ; t5 = (quinta - r + 12) % 12
maior (4,7) | menor (3,7) | diminuto (3,6) | aumentado (4,8)
cifra: nome da raiz + ("" | "m" | "°" | "+")
romano: maiúsculo para maior/aumentado; minúsculo para menor/diminuto, com "°" ou "+"
```

**Vetores:**
- Mi eólio: `Em F♯° G Am Bm C D` (i ii° III iv v VI VII).
- Mi dórico: `Em F♯m G A Bm C♯° D`.
- Dó jônio: `C Dm Em F G Am B°`.

**Funções (T, S, D)** só para jônio e eólio:
- Jônio: `T S T S D T D`.
- Eólio: `T S T S D S D`.
Outros modos: sem função (mostrar apenas o grau).

## 5. Dominantes secundários e empréstimo modal

- **Dominante secundário** de cada grau `i` (exceto o grau 0, diminutos e aumentados): acorde maior com sétima menor, raiz em `(scale[i] + 7) % 12`. Cifra `X7`, rótulo `X7→alvo`.
  - Dó jônio: `A7→Dm`, `B7→Em`, `C7→F`, `D7→G`, `E7→Am`.
- **Empréstimo modal:** acordes do modo paralelo (mesma tônica).
  - Modos de terça maior (jônio, lídio, mixolídio): empresta do eólio, graus iv, ♭VI, ♭VII (índices 3, 5, 6). Dó: `Fm`, `A♭`, `B♭`.
  - Modos de terça menor (dórico, frígio, eólio, lócrio): empresta do jônio, graus I, IV, V (índices 0, 3, 4). Mi eólio: `E`, `A`, `B`.

## 6. Círculo

Posições por **quintas** (índice no anel, 0 a 11, no sentido horário a partir do topo):
- Anel externo (tons maiores) para o pc `p`: `idx = (p * 7) % 12`. Ordem: C G D A E B F♯ D♭ A♭ E♭ B♭ F.
- Anel interno (menores): para a tônica menor `r`: `idx = (((r + 3) % 12) * 7) % 12`. Ordem: a e b f♯ c♯ g♯ e♭ b♭ f c g d.
- Acorde maior ou aumentado vai ao anel externo; menor e diminuto, ao interno.
- Pc do nó externo `i`: `(i * 7) % 12`. Pc da tônica menor do nó interno `i`: `((i * 7) % 12 + 9) % 12`.

Posições **tonais** (cromáticas): índice = pc (C no topo, 30° por semitom). Escala vira polígono: aresta entre notas vizinhas da escala, **cheia** se a distância é de 2 semitons e **tracejada** se for 1.

**Vetores:** E maior → externo 4; E menor → interno 1; C maior → externo 0; A menor → interno 0.

Nomes de intervalo para a dica (semitons de 0 a 11): uníssono, 2ª menor, 2ª maior, 3ª menor, 3ª maior, 4ª justa, trítono, 5ª justa, 6ª menor, 6ª maior, 7ª menor, 7ª maior.

## 7. Braço: sistemas de visualização

Entrada: `tuning.strings` (MIDI da corda 1, a mais aguda, até a 6), casas 0 a 15 (ou `maxFret`).

Cada nota do braço: `pc = (open + fret) % 12`; se `pc` está na escala, tem `degree = índice na escala`.

### 7.1 Todas as notas
Todas as posições cuja nota está na escala.

### 7.2 Pentatônica
Graus usados: se a terça da escala é menor (`(scale[2]-scale[0]+12)%12 == 3`), graus `[0,2,3,4,6]`; senão `[0,1,2,4,5]`.

### 7.3 Posições de N notas por corda (3 notas por corda; pentatônica usa 2)
```
posições de 3 notas: 7 (índice 0 a 6); de pentatônica: 5 (índice 0 a 4)
corda grave: notas do conjunto, em ordem crescente de casa; começar no índice "sub"
cada corda seguinte: começar na primeira nota do conjunto cuja altura (MIDI)
  é maior que a última nota tomada na corda anterior
tomar "per" notas consecutivas da corda
interromper se a corda não tiver notas suficientes ou passar do limite de casas
```

Numeração por altura a partir da corda grave. Sistema também conhecido como 3NPS; P3 encerrada como não-pendência.

**Vetores (afinação padrão):**
- Dó maior, `sub = 0`, 3 por corda: corda 6 casas 0,1,3 (E F G); corda 5 casas 0,2,3 (A B C); corda 4 casas 0,2,3 (D E F); corda 3 casas 0,2,4 (G A B); corda 2 casas 1,3,5 (C D E); corda 1 casas 1,3,5 (F G A).
- Lá menor pentatônica, `sub = 2`: corda 6 casas 5,8; corda 5 casas 5,7; corda 4 casas 5,7; corda 3 casas 5,7; corda 2 casas 5,8; corda 1 casas 5,8.

### 7.4 CAGED (aproximado)
Usa o **maior pai** da escala. Janelas de casas para o Dó maior, em ordem C A G E D: `[0,3] [2,5] [4,8] [7,10] [9,12]`. Para outra tônica, somar `parentMajorPc` ao início (módulo 12), mantendo a largura; mostrar também a janela uma oitava acima (+12) se couber em 15 casas. Mostrar as notas da escala dentro da janela. P4 decidida: derivar as cinco formas reais do acorde; a aproximação atual permanece até implementar (roadmap 3.4).

### 7.5 Exibição
- `escala`: tudo do sistema; `tríade`: só notas do acorde selecionado (ou do acorde do grau I se nenhum); `fundamental`: só o grau 0.
- Região realçada: do menor ao maior traste usado (exceto corda solta), com numeração das casas em destaque.
- Visão de celular: mostrar apenas as casas da região (incluir a pestana se a região começa em casa ≤ 2); largura da casa ampliada (máximo 80 px).

## 8. Formas de acorde e adaptação à afinação

Formas móveis (frets da corda 6 à 1, `-1` = não toca), com `n` = casa da raiz:

| Qualidade | Forma | Fórmula | `n` |
|---|---|---|---|
| maior | E | `[n, n+2, n+2, n+1, n, n]` | `(root - 4 + 12) % 12` |
| maior | A | `[-1, n, n+2, n+2, n+2, n]` | `(root - 9 + 12) % 12` |
| maior | D | `[-1, -1, n, n+2, n+3, n+2]` | `(root - 2 + 12) % 12` |
| menor | Em | `[n, n+2, n+2, n, n, n]` | `(root - 4 + 12) % 12` |
| menor | Am | `[-1, n, n+2, n+2, n+1, n]` | `(root - 9 + 12) % 12` |
| menor | Dm | `[-1, -1, n, n+2, n+3, n+1]` | `(root - 2 + 12) % 12` |
| diminuto | D | `[-1, -1, n, n-2, n-3, n-2]` | `(root - 2 + 12) % 12`, somar 12 se `n < 4` |
| aumentado | — | sem forma pronta | — |

**Adaptação à afinação:** as formas acima assumem a afinação padrão (`STD = [40,45,50,55,59,64]`, da corda 6 à 1). Para a afinação `T` (também da corda 6 à 1):

```
novaCasa[i] = (STD[i] + casa[i]) - T[i]
se casa[i] == -1, ou novaCasa < 0, ou novaCasa > 15  →  -1 (não toca)
```

Casa base do diagrama: 0 se a maior casa for ≤ 4; senão `(menor casa positiva) - 1`.

**Vetores:**
- G maior, forma de E: `n = 3` → `[3,5,5,4,3,3]`.
- C maior, forma de A: `n = 3` → `[-1,3,5,5,5,3]`.
- A maior, forma de D: `n = 7` → `[-1,-1,7,9,10,9]`.
- Mi maior, forma de E (`n = 0`) em Drop D (corda 6 = 38): `[2,2,2,1,0,0]`.

## 9. Funções para o modo composição (M12)

Decisão final no ADR-011 (`docs/adr/ADR-011-deteccao-tom.md`). Tudo é sugestão: nunca altera `Score`, `keyHint` nem a armadura declarada.

- **Detecção de tom:** histograma de classes de altura `H[pc]` ponderado pela duração das notas (soma das durações; sem notas → lista vazia). Correlação de Pearson com os perfis de Krumhansl-Kessler (maior `[6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]`; menor `[6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]`) em cada uma das 24 tonalidades (12 tônicas × maior/menor, perfil deslocado para a tônica). Ordena por `score` (r bruto) decrescente; empate por tônica crescente e depois maior antes de menor; variância zero → `r = 0`. Detecta só jônio/eólio; modos gregos são escolha em `keyHint.mode`. Escala natural isolada com durações iguais é ambígua com o relativo maior (mesmas classes de altura); a ênfase de tônica/duração decide. Resultado = lista ordenada com pontuação; o primeiro é a sugestão detectada. Na interface (`detectedKeySuggestions`), com notas o detectado vem primeiro (`tom detectado`), seguido do relativo e dos vizinhos; sem notas/duração zero, mantém o tom atual e os vizinhos. Nada grava em `Score`/`keyHint` até o usuário clicar.
- **Acordes por compasso:** notas que intersectam o compasso, pesadas pela duração do trecho **dentro** do compasso. Candidatos: 7 tríades diatônicas, 7 tétrades diatônicas (cifra por intervalos: `maj7`, `7`, `m7`, `m7♭5`, `°7`; fora dos modos diatônicos, notação sistemática por intervalos) e 3 tríades de empréstimo modal, deduplicados por conjunto de classes de altura. `cobertura = Σ H[pc do acorde] / W`; `fora = 1 - cobertura`; `score = cobertura - 0,5 × fora`; descarta cobertura zero. Ordena por `score` decrescente (empate: ordem de geração), devolve as melhores `N` (padrão 3) com cifra, tons, numeral, família, pontuação, cobertura e razão (`<origem> · cobre <N>%`). A pontuação de `analyzeMeasure` passa a usar este critério.
- **Próximos acordes:** grau atual resolvido pela raiz na escala; raiz não diatônica cai na tríade diatônica de maior interseção de tons (empate → menor grau); grau numérico fora de inteiro `0..6` devolve lista vazia. Tabela por grau (candidatos `[grau, razão]`): 0→`[4 dominante, 5 relativo, 3 subdominante]`; 1→`[4 dominante, 0 resolução, 6 relativo]`; 2→`[5 relativo, 3 subdominante, 0 resolução]`; 3→`[0 resolução, 4 dominante, 1 relativo]`; 4→`[0 resolução, 5 relativo, 3 subdominante]`; 5→`[3 subdominante, 1 relativo, 0 resolução]`; 6→`[0 resolução, 2 relativo, 4 dominante]`. Scores 1,0 / 0,7 / 0,5 na ordem; as três tríades de empréstimo ainda ausentes entram com 0,3 e razão `empréstimo modal`; exclui o acorde atual. Função do destino por `functions(mode)` (T/S/D; `null` em modos gregos e empréstimos). Ordena por `score` decrescente, empate pela ordem de inserção.
- **Dificuldade por compasso:** combina extensão (span) máxima da mão, saltos de posição e trocas de corda (reutiliza os custos de `docs/fingering.md`): `1,5 × span + 0,5 × saltos + 0,5 × trocas`; `Baixa` até 4,5, `Média` até 7, `Alta` acima de 7.
- **Nota fora da escala:** `pc` não pertence à escala do tom atual. Gera aviso visual, nunca bloqueio.

## 10. Comentários de caráter (dicas de tom)

Cada tom/modo tem um comentário curto de caráter (ex.: "Melancólico e introspectivo"). A lista vive em um módulo de dados (`core/theory/moods.ts`) e pode ser editada sem tocar em algoritmos.
