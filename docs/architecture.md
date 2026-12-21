# Arquitetura

## Camadas

- `src/core/`: TypeScript puro. Modelo, teoria, formatos, digitação e exportação.
- `src/services/`: integração com áudio, alphaTab e Dexie.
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

Somente dependências listadas e aprovadas por ADR podem ser adicionadas. React, TypeScript e Vitest são escolhas técnicas a confirmar na inicialização do projeto.

## Separação de dados

- `Score`: dados persistidos e exportáveis.
- `ViewState`: quebras de linha e fundo da partitura.
- `SelectionStore`: seleção, prévias e estado efêmero.
- Preferências globais: tema, esquema de cores, modo e opções do braço.

Mudança de afinação recalcula posições sugeridas. Posições manuais impossíveis são sinalizadas; mudar casas é uma operação explícita.
