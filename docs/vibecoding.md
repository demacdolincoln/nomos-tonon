# Fluxo de vibecoding

## Princípios

1. Documentação é fonte da verdade.
2. Uma tarefa por vez no marco ativo.
3. Teste antes do código no núcleo.
4. PR pequeno e critério de aceite único.
5. Dúvidas ficam em `roadmap.md`.
6. Som, aparência e fluidez são revisados por humanos.

## Ciclo

1. Copiar o modelo de tarefa.
2. Abrir sessão nova com o prompt de início.
3. Aprovar plano curto.
4. Escrever teste falhando.
5. Implementar.
6. Rodar `npm run check`.
7. Atualizar documentação e status.
8. Revisar em sessão separada.
9. Commit/PR.
10. Fechar sessão com próximo passo exato.

## Contextos

| Tipo | Ler |
|---|---|
| Núcleo | AGENTS, architecture, domain-model, formats/theory/fingering, testing |
| UI | AGENTS, ui-spec, design-system, architecture |
| Integração alphaTab | AGENTS, architecture, ui-spec seção 5, ADR-008 |
| Decisão | AGENTS, architecture e ADRs relacionados |

## Commits

- Ramo: `m7/circulo-tonal`, `m3/viterbi`.
- Mensagem: `M7: círculo tonal (alterna quintas/tonal)`.
- Um PR por tarefa.

## Anti-padrões

- Inventar requisito não registrado.
- Alterar fixtures para passar.
- Dependência sem ADR.
- Mudança grande em um PR.
- Cores ou fontes fora dos tokens.
- Misturar estado de visualização com `Score`.
- Corrigir sintoma sem teste do bug.
