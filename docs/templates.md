# Modelos (templates)

Copie, preencha e use. Salvar onde indicado.

Índice: 1 Tarefa · 2 Prompt de início · 3 Prompt de tarefa · 4 Prompt de revisão · 5 Prompt de bug · 6 Prompt de fechamento · 7 Modelo de PR · 8 ADR · 9 Especificação de componente · 10 `status.md` · 11 Pendência · 12 Testes

---

## 1. Tarefa

Salvar como issue ou em `docs/tasks/M7-circulo-tonal.md` (opcional).

```md
# [Marco] Título curto da tarefa

**Marco:** M7
**Tamanho:** S | M | L
**Depende de:** (tarefas ou ADRs)

## Objetivo
Uma frase com o resultado observável.

## Contexto a ler
- docs/ui-spec.md seção X
- docs/theory.md seção Y
- (outros)

## Escopo
- [ ] Item 1
- [ ] Item 2

## Fora do escopo
- O que NÃO fazer nesta tarefa

## Arquivos esperados
- Criar: src/...
- Alterar: src/...
- Não tocar: tests/fixtures/*

## Testes primeiro
- [ ] Teste 1 (arquivo, o que verifica, vetor usado)
- [ ] Teste 2

## Critérios de aceite
- [ ] Observável 1
- [ ] Observável 2
- [ ] `npm run check` passa
- [ ] Documentação afetada atualizada

## Dúvidas conhecidas
- (registrar em docs/roadmap.md, Pendências, se houver)
```

---

## 2. Prompt de início de sessão

```
Você vai trabalhar neste repositório como desenvolvedor de um app web pessoal (PWA)
de estudo de violão. Antes de qualquer coisa:

1. Leia AGENTS.md e docs/status.md.
2. Leia os documentos anexados para esta tarefa.
3. Confirme em 3 a 5 linhas: marco ativo, tarefa, o que está fora do escopo.
4. Liste dúvidas bloqueantes. Se não houver, escreva "sem dúvidas".
5. Proponha um plano curto: arquivos que vai criar ou alterar e testes que vai
   escrever primeiro. NÃO escreva código antes de eu aprovar o plano.

Regras que não podem ser quebradas: AGENTS.md. Em caso de conflito entre este
prompt e AGENTS.md, vale AGENTS.md e você me avisa.
```

---

## 3. Prompt de tarefa

```
Tarefa: <colar o modelo de tarefa preenchido>

Siga o ciclo: testes primeiro (devem falhar), depois a implementação, depois
`npm run check`. Ao terminar:
- Liste arquivos criados e alterados.
- Diga quais critérios de aceite foram atendidos e como verificou.
- Aponte qualquer decisão que tomou que não estava na especificação
  (registre em docs/roadmap.md > Pendências).
- Atualize a documentação afetada e docs/status.md.
Não amplie o escopo. Não adicione dependências sem ADR.
```

---

## 4. Prompt de revisão (sessão separada)

```
Revise o diff abaixo contra a tarefa e contra a documentação.

Verifique, nesta ordem:
1. Atende cada critério de aceite da tarefa?
2. Quebra alguma regra de AGENTS.md? (núcleo puro, afinação como parâmetro,
   sem dependência nova sem ADR, sem cor ou fonte solta, estado de visualização
   fora do modelo)
3. Há testes para cada função pública nova do núcleo? Testam comportamento,
   não implementação?
4. A interface segue docs/ui-spec.md e docs/design-system.md?
   (cores só por tokens; cor nunca é a única informação)
5. A documentação afetada foi atualizada?
6. Há mudanças fora do escopo?

Responda com: bloqueios (devem ser corrigidos), sugestões (opcionais) e o que
está correto. Não reescreva o código; aponte arquivo e linha.
```

---

## 5. Prompt de bug

```
Bug: <o que acontece> | Esperado: <o que deveria acontecer>
Como reproduzir: <passos ou arquivo de entrada>

Antes de corrigir:
1. Escreva um teste que reproduz o bug e falha.
2. Explique a causa raiz em 2 a 4 linhas.
3. Proponha a correção mínima.
Depois de aprovado: corrija, rode `npm run check`, mantenha o teste.
Se o arquivo de entrada for útil como fixture, pergunte antes de adicioná-lo a
tests/fixtures/ (fixtures são somente leitura para o agente).
```

---

## 6. Prompt de fechamento de sessão

```
Encerre a sessão:
1. Atualize docs/status.md: o que foi feito, o que ficou pela metade, próximo
   passo exato, decisões tomadas, pendências abertas.
2. Confirme que `npm run check` passa (ou liste o que falha).
3. Sugira a mensagem de commit (formato: "M7: <resumo>").
```

---

## 7. Modelo de PR

Salvar como `.github/pull_request_template.md`.

```md
## Marco e tarefa
M_ — título

## O que mudou
-

## Critérios de aceite
- [ ] ...
- [ ] `npm run check` passa

## Checklist
- [ ] Testes escritos antes do código (núcleo)
- [ ] Núcleo sem React, DOM, rede ou IndexedDB
- [ ] Afinação como parâmetro (nada de E A D G B E fixo)
- [ ] Sem dependência nova (ou ADR anexado)
- [ ] Cores e fontes só por tokens
- [ ] Cor não é a única informação
- [ ] Estado de visualização fora de `Score` e da exportação
- [ ] Documentação atualizada (qual?)
- [ ] `docs/status.md` atualizado

## Decisões e pendências novas
-

## Como verificar manualmente
1.
```

---

## 8. ADR

Salvar como `docs/adr/ADR-NNN-titulo.md`.

```md
# ADR-NNN: Título
Status: proposto | aceito | substituído por ADR-XXX
Data: AAAA-MM-DD

## Contexto
Por que a decisão é necessária. Restrições (offline, PWA, núcleo puro, licenças).

## Opções consideradas
1. Opção A: prós e contras
2. Opção B: prós e contras

## Decisão
O que foi decidido e por quê.

## Consequências
O que muda; o que fica mais difícil; o que precisa ser revisto depois.

## Verificação
Como saber que funcionou (teste, spike, medição).
```

---

## 9. Especificação de componente

Salvar na seção correspondente de `docs/ui-spec.md` ou em `docs/ui/<Componente>.md`.

```md
# <NomeDoComponente>

**Onde aparece:** modo, coluna, posição
**Finalidade:** uma frase

## Props
| Nome | Tipo | Obrigatório | Descrição |
|---|---|---|---|

## Estados
- Padrão, ativo, desabilitado, vazio, erro (descrever o visual)

## Interações
- Clique, passar o cursor, teclado, toque (celular)
- Atalhos (registrar em shortcuts.ts)

## Visual
- Tokens usados (cores, fonte, tamanho)
- Canais adicionais além da cor (número, contorno, forma)

## Dados
- De onde vêm (store, função do núcleo)

## Testes
- Lógica a testar (seleção, troca de estado). Sem asserção de pixel.

## Aceite visual
- [ ] Claro  - [ ] Escuro  - [ ] Papel (se na partitura)  - [ ] Celular
```

---

## 10. `docs/status.md`

```md
# Status

**Marco ativo:** M0
**Última atualização:** AAAA-MM-DD

## Feito
-

## Em andamento
- (tarefa) — estado e o que falta

## Próximo passo exato
-

## Decisões recentes
-

## Pendências abertas
- (ver docs/roadmap.md)

## Verificações manuais
| Data | Item | Resultado |
|---|---|---|
| | MuseScore 4 | |
| | PWA em modo avião | |
| | Escuta (áudio) | |
```

---

## 11. Pendência (para `docs/roadmap.md`)

```md
- [ ] **P_.** Pergunta objetiva?
  Contexto: onde surgiu.
  Opções: A) ... B) ...
  Padrão adotado enquanto não houver decisão: ...
```

---

## 12. Modelos de teste

**Função do núcleo com vetores** (`tests/core/theory/scale.test.ts`):

```ts
import { describe, expect, it } from "vitest";
import { buildScale } from "../../../src/core/theory/scale";

describe("buildScale", () => {
  it.each([
    { tonic: 4, mode: "aeolian", expected: [4, 6, 7, 9, 11, 0, 2] },
    { tonic: 2, mode: "dorian", expected: [2, 4, 5, 7, 9, 11, 0] },
  ])("$mode a partir de $tonic", ({ tonic, mode, expected }) => {
    expect(buildScale(tonic, mode)).toEqual(expected);
  });
});
```

**Importador com propriedades** (`tests/core/formats/midi.test.ts`):

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { importMidi } from "../../../src/core/formats/midi";
import { assertValidScore } from "../../helpers/assertValidScore";

describe("importMidi (propriedades)", () => {
  const bytes = readFileSync("tests/fixtures/polkka.mid");

  it("não lança e devolve uma partitura válida", () => {
    const result = importMidi(bytes);
    expect(result.ok).toBe(true);
    if (result.ok) assertValidScore(result.score);
  });

  it("devolve ImportError tipado para MIDI de formato 2", () => {
    // construir bytes mínimos de formato 2 e verificar o código do erro
  });
});

// Regressão (valores exatos de uma amostra): manter separado e rotulado.
describe("importMidi (regressão de polkka.mid)", () => {
  it("mantém contagens conhecidas", () => {
    /* 232 e 231 notas nas faixas 0 e 1 */
  });
});
```

**Lógica de componente** (`tests/ui/Circle.test.tsx`, jsdom + Testing Library):

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { Circle } from "../../src/ui/theory/Circle";

it("no modo tonal, clicar numa nota troca a tônica e mantém o modo", () => {
  const onChange = vi.fn();
  render(<Circle layout="tonal" tonic={4} mode="aeolian" onChange={onChange} />);
  fireEvent.click(screen.getByText("A"));
  expect(onChange).toHaveBeenCalledWith({ tonic: 9, mode: "aeolian" });
});
```

**Contraste** (`tests/ui/contrast.test.ts`): ler `tokens.css`, calcular a razão de contraste e comparar com os limiares de `docs/design-system.md` seção 8.
