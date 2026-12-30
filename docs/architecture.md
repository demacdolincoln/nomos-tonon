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

Mudança de afinação ou capo mantém as alturas. Posição manual adapta-se na mesma corda quando possível; se não couber, a sugestão escolhe a nova posição; nota inalcançável fica sem posição (fora da tablatura), com sinalização, sem tocar no playback e ainda exportada no MusicXML. A oitava global muda a altura e recalcula a posição contra o braço real. "Voltar às sugestões" é ação explícita do usuário sobre a tablatura, com desfazer; "manter casas" não existe.

## Estado atual (dívida registrada)

`src/state/` está vazio: seleção, tema, fundo e edição vivem em `useState` e `localStorage`. O tipo `ViewState` e `Annotation` ainda não existem no código; ver `docs/domain-model.md` e `docs/roadmap.md` (itens 2.2 e 2.3). A persistência usa IndexedDB nativo (ADR-015), não Dexie. A tablatura própria em SVG é dívida temporária: a decisão é migrar a interação para o alphaTab (ADR-008, item 6.7).
