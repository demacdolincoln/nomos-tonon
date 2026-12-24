# Fluxo de trabalho com agentes de IA

Como conduzir o desenvolvimento por "vibecoding" sem perder controle. Os modelos de prompt e de documentos estão em `docs/templates.md`.

## 1. Princípios

1. **A documentação é a fonte da verdade.** O agente não "lembra" da conversa anterior; lembra do repositório. Decisão que não está em `docs/` não existe.
2. **Uma tarefa por vez**, no marco ativo de `docs/roadmap.md`.
3. **Teste antes do código** para tudo em `src/core/`. Na interface, teste a lógica de interação, não o pixel.
4. **PR pequeno:** uma tarefa, um commit (ou poucos), um critério de aceite.
5. **Dúvida de decisão** (musical, visual ou de produto) vira pendência registrada. Nunca escolha silenciosa.
6. **Você revisa o que um teste não pega:** som, aparência, fluidez de uso e fidelidade musical.

## 2. Ciclo de cada tarefa

1. **Escolher** a próxima tarefa do marco ativo e copiar o modelo de tarefa (`templates.md`, seção 1).
2. **Montar o contexto** (seção 3) e abrir uma sessão nova do agente com o prompt de início.
3. **Plano curto:** o agente descreve em poucas linhas o que vai fazer, os arquivos que vai tocar e os testes que vai escrever. Você aprova ou corrige.
4. **Testes primeiro** (falhando), depois a implementação.
5. **Verificar:** `npm run check` (typecheck, lint, testes). Para interface, abrir `npm run dev` e a galeria `/dev/gallery`.
6. **Atualizar a documentação afetada** e `docs/status.md`.
7. **Revisar** com o prompt de revisão, em uma sessão separada, olhando o diff contra o modelo de tarefa.
8. **Commit/PR** com a mensagem no formato da seção 6.
9. **Encerrar a sessão** com o prompt de fechamento (resumo e próximo passo em `docs/status.md`).

## 3. Pacotes de contexto por tipo de tarefa

Anexe apenas o necessário, para o agente não se perder.

| Tipo | Anexar |
|---|---|
| Núcleo (modelo, formatos) | `AGENTS.md`, `architecture.md`, `domain-model.md`, `formats.md`, `testing.md` |
| Digitação | `AGENTS.md`, `domain-model.md`, `fingering.md`, `testing.md` |
| Teoria | `AGENTS.md`, `theory.md`, `domain-model.md` (afinação), `testing.md` |
| Componente de interface | `AGENTS.md`, `ui-spec.md` (seção do componente), `design-system.md`, `architecture.md` |
| Integração alphaTab | `AGENTS.md`, `architecture.md`, `ui-spec.md` (seção 5), ADR-008 |
| Decisão/spike | `AGENTS.md`, `architecture.md`, ADRs relacionados |

Regra: se o agente precisar de um documento que não foi anexado, ele **pede**, não presume.

## 4. Pontos de revisão humana (obrigatórios)

| Quando | O que você confere |
|---|---|
| Fim do M5, M7, M9, M11 | Galeria e telas nos temas claro e escuro, e nos três fundos da partitura |
| Fim do M4 | Abrir o MusicXML exportado no MuseScore 4 (e MuseScore Mobile) |
| Fim do M8 e do M12 | Ouvir escala, acorde, progressão e prévias |
| Fim do M3 | Olhar a digitação sugerida de 2 ou 3 peças reais |
| Qualquer pendência musical | Decidir e registrar em `docs/roadmap.md` |

## 5. Anti-padrões (o que dá errado em vibecoding)

- **Agente inventa requisito** que não está no `ui-spec.md`. Resposta: pedir que aponte a seção da especificação em que se baseou.
- **Alterar fixtures** para fazer um teste passar. Fixtures são read-only; se o teste está errado, corrija o teste.
- **Dependência nova** sem ADR. O lint de dependências e a regra de PR devem barrar.
- **Mudança grande de uma vez** (várias tarefas no mesmo PR). Recuse e peça para dividir.
- **Cores e fontes soltas** em componentes (hexadecimais, `font-family` solto). Tudo vem de `tokens.css`.
- **Esquecer o estado de visualização:** quebra de linha, fundo da partitura e seleção não entram em `Score` nem na exportação.
- **Corrigir sintoma e não causa:** pedir ao agente um teste que reproduza o bug antes da correção.
- **Contexto longo demais:** sessões muito longas degradam. Prefira sessões curtas e fechamentos frequentes.

## 6. Commits e ramos

- Ramo: `m7/circulo-tonal`, `m3/viterbi`, `fix/invariante-capo`.
- Mensagem: `M7: círculo tonal (alterna quintas/tonal)` + corpo com o critério de aceite atendido.
- Um PR por tarefa; descrição pelo modelo de PR (`templates.md`).
- Etiquetas de commit opcionais: `feat`, `fix`, `docs`, `test`, `chore`.

## 7. Comandos padrão

```
npm run dev          # servidor local
npm run check        # typecheck + lint + test (use antes de todo commit)
npm test             # todos os testes
npm run test:core    # só src/core (rápido)
npm run typecheck    # tsc --noEmit
npm run lint         # inclui a regra de dependências
```

Opcional (cada item com ADR se exigir dependência nova): gancho de pré-commit que roda `npm run check`; integração contínua simples que roda os mesmos comandos a cada envio.

## 8. Como pedir bem

- Diga o **resultado observável**, não a implementação ("ao clicar na nota C no círculo tonal, a tônica muda e o modo é mantido").
- Aponte a **seção da especificação** (`ui-spec.md` 4.2) e o **vetor de teste** (`theory.md` seção 6).
- Declare o que **não** deve ser feito na tarefa.
- Peça o plano antes do código quando a tarefa tocar mais de 3 arquivos.
- Se algo for ambíguo, peça que o agente **liste as dúvidas** antes de implementar.

## 9. Preparação inicial do repositório (antes do M0)

1. Criar o repositório e copiar os documentos de `docs/` e `AGENTS.md`.
2. Copiar as fixtures para `tests/fixtures/` (somente leitura).
3. Criar `docs/status.md` pelo modelo.
4. Criar `docs/adr/` com os ADRs 001, 003 e 004 já aceitos.
5. Abrir a primeira sessão com o prompt de início, pedindo o plano do M0.

## 10. Quando mudar o plano

Mudou o escopo ou uma decisão? Atualize **primeiro** os documentos (`ui-spec`, `roadmap`, ADR), depois o código. Registre em `docs/status.md` o que mudou e por quê.
