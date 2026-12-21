# Modelos

## Tarefa

```md
# [Marco] Título

**Marco:** M_
**Tamanho:** S | M | L
**Depende de:** tarefas ou ADRs

## Objetivo
Resultado observável em uma frase.

## Contexto
- docs/...

## Escopo
- [ ] ...

## Fora do escopo
- ...

## Arquivos esperados
- Criar:
- Alterar:
- Não tocar:

## Testes primeiro
- [ ] ...

## Critérios de aceite
- [ ] ...
- [ ] npm run check passa
- [ ] documentação atualizada

## Dúvidas
- Pendências conhecidas
```

## Prompt de início

```text
Leia AGENTS.md e docs/status.md.
Leia os documentos anexados.
Confirme marco, tarefa e fora do escopo em 3–5 linhas.
Liste dúvidas bloqueantes.
Proponha plano e testes. Não escreva código antes da aprovação.
```

## Prompt de revisão

```text
Revise o diff contra a tarefa e contra a documentação.
Ordene a resposta: bloqueios, sugestões e correções já corretas.
Verifique critérios, regras de AGENTS.md, testes, interface e escopo.
Aponte arquivo e linha; não reescreva o código.
```

## Prompt de bug

```text
Bug: ... | Esperado: ...
Antes de corrigir: adicione teste que falha, explique a causa raiz e proponha correção mínima.
Só corrigir após aprovação.
```

## Prompt de fechamento

```text
Atualize docs/status.md.
Confirme npm run check ou liste falhas.
Sugira mensagem de commit no formato "M_: resumo".
```

## PR

```md
## Marco e tarefa

M_ — título

## O que mudou

- ...

## Critérios de aceite

- [ ] ...
- [ ] npm run check passa

## Checklist

- [ ] Núcleo puro
- [ ] Afinação como parâmetro
- [ ] Sem dependência sem ADR
- [ ] Tokens usados
- [ ] Estado de visualização separado
- [ ] status atualizado

## Decisões e pendências

- ...
```

## ADR

```md
# ADR-NNN: Título
Status: proposta | aceita | substituída
Data: AAAA-MM-DD

## Contexto
## Opções
## Decisão
## Consequências
## Verificação
```
