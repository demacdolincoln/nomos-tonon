# Arquitetura

## Camadas

- `src/core/`: TypeScript puro. Modelo, teoria, formatos, digitação e exportação.
- `src/services/`: integração com áudio (Web Audio), alphaTab (pauta e tablatura) e IndexedDB nativo.
- `src/state/`: stores de projeto, seleção, visualização, teoria e áudio.
- `src/ui/`: componentes React e estilos.

O núcleo não importa React, DOM, rede, IndexedDB ou APIs de áudio.

## Pastas

```text
src/
  core/
    theory/
    formats/
    fingering/
  services/
    audio/
    render/
    storage/
  state/
  ui/
    styles/
    shell/
    shared/
    theory/
    score/
public/fonts/
tests/
  core/
  ui/
  fixtures/
docs/
```

## Dependências existentes

Somente dependências listadas e aprovadas por ADR podem ser adicionadas.

| Dependência | Para quê | ADR |
|---|---|---|
| react, react-dom | interface | 013 |
| typescript, vite, @vitejs/plugin-react, vitest, eslint, typescript-eslint | base técnica | 013 |
| @coderline/alphatab, @coderline/alphatab-vite | pauta e tablatura (leitura) | 008 |

Sem dependência para áudio (Web Audio API do navegador, ADR-009) nem para o projeto salvo
(IndexedDB nativo, ADR-015).

## Separação de dados

- `Score`: dados persistidos e exportáveis.
- `ViewState`: quebras de linha e fundo da partitura.
- `SelectionStore`: seleção, prévias e estado efêmero.
- Preferências globais: tema, esquema de cores, modo e opções do braço.

Mudança de afinação ou oitava mantém as alturas: posições manuais válidas permanecem, posições manuais incompatíveis são recalculadas pelo custo com aviso e opção de desfazer (nunca em silêncio). "Manter casas" e "voltar às sugestões" são operações explícitas separadas.

## Estado atual (dívida registrada)

`src/state/` está vazio: seleção, tema, fundo e edição vivem em `useState` e `localStorage`. O tipo `ViewState` e `Annotation` ainda não existem no código; ver `docs/domain-model.md` e `docs/roadmap.md` (itens 2.2 e 2.3). A persistência usa IndexedDB nativo (ADR-015), não Dexie. A tablatura própria em SVG é dívida temporária: a decisão é migrar a interação para o alphaTab (ADR-008, item 6.7).
