# Estratégia de testes

## Núcleo

- Funções puras de `src/core/` devem ter testes em `tests/core/`.
- Testes primeiro para comportamentos introduzidos.
- Usar vetores explícitos para teoria e digitação.
- Importadores devem verificar propriedades e invariantes.

## Fixtures

Fixtures são amostras somente leitura. Não são especificação nem podem ser alteradas por testes.

Para importadores:

1. Importar não lança exceção ou retorna `ImportError` tipado.
2. Resultado passa em `assertValidScore` (que usa `validateScore`, de `src/core/model/validate.ts`).
3. Campos obrigatórios existem.
4. Dados sujos produzem avisos.
5. Valores exatos ficam em testes de regressão separados e rotulados.

## Interface

- Testar interação, seleção, troca de estado e atalhos.
- Não fazer asserções de pixel.
- Usar jsdom + Testing Library.
- Contraste é testado a partir de `tokens.css`.

## Verificações manuais

- MuseScore 4.
- MuseScore Mobile.
- PWA offline.
- Escuta de áudio.
- Registros em `docs/status.md`.
