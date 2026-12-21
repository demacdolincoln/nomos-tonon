# M0 — Base do projeto

**Marco:** M0
**Tamanho:** S
**Depende de:** nenhum

## Objetivo

Criar a base técnica mínima para desenvolver o produto com testes e comandos de verificação reproduzíveis.

## Contexto

- `AGENTS.md`
- `docs/architecture.md`
- `docs/status.md`
- `docs/roadmap.md`

## Escopo

- [ ] Inicializar o projeto TypeScript.
- [ ] Definir scripts de desenvolvimento e verificação.
- [ ] Criar a estrutura mínima de `src/core`, `src/ui`, `tests` e `public/fonts`.
- [ ] Configurar o primeiro teste automatizado.
- [ ] Criar `.gitignore` adequado.

## Fora do escopo

- Implementar funcionalidades dos marcos M1–M13.
- Adicionar dependências sem ADR.
- Criar interfaces ou dados de produto.

## Arquivos esperados

- Criar: `package.json`, configuração de TypeScript, lint e testes.
- Criar: testes mínimos.
- Alterar: `docs/status.md`.
- Não tocar: fixtures inexistentes e documentação de especificação.

## Testes primeiro

- [ ] Configuração de testes inicia sem erro.
- [ ] `npm run check` executa typecheck, lint e testes.

## Critérios de aceite

- [ ] Projeto inicia localmente.
- [ ] `npm run check` passa.
- [ ] Estrutura do repositório corresponde a `docs/architecture.md`.
- [ ] Documentação afetada atualizada.

## Dúvidas conhecidas

- Escolhas específicas de scaffolding e ferramentas devem seguir ADR ou ficar registradas antes da implementação.
