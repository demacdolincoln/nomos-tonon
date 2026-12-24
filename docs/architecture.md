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

Mudança de afinação recalcula posições sugeridas. Posições manuais impossíveis são sinalizadas; mudar casas é uma operação explícita.
