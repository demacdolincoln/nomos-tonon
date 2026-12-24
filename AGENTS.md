# AGENTS.md — Ponto de entrada para agentes de IA (v2)

Este arquivo é o primeiro que um agente deve ler. Ele aponta para o resto da documentação e define as regras de trabalho.

## O que é o projeto
Ferramenta pessoal, web (PWA), para estudo e rascunho de música para violão clássico. Dois modos:
1. **Teoria:** explorar escalas, modos, campos harmônicos, círculo de quintas (e círculo tonal), acordes e braço do violão, com diagramas.
2. **Composição:** editor de partitura + tablatura (duas vozes), importação de MIDI, MusicXML e GP3/GP4/GP5, sugestão de digitação (cordas e casas), cifras por compasso, painéis de harmonia e de edição por nota.
3. **Exportação** de MusicXML para o MuseScore, que é a fonte final da partitura.

Não é um produto. Não há servidor, contas, nem sincronização. Tudo roda no navegador, com dados em IndexedDB.

## Mapa da documentação
| Arquivo | Conteúdo | Quando ler |
|---|---|---|
| `AGENTS.md` | Este arquivo: regras gerais | Sempre, primeiro |
| `docs/status.md` | Onde paramos, próximo passo | Sempre, no início da sessão |
| `docs/roadmap.md` | Marcos, critérios de aceite, pendências | Antes de começar uma tarefa |
| `docs/architecture.md` | Camadas, módulos, dependências | Antes de criar qualquer módulo |
| `docs/domain-model.md` | Modelo de dados e invariantes | Antes de tocar em notas, compassos, afinação |
| `docs/formats.md` | Importação e exportação (MIDI, GP, MusicXML) | Ao trabalhar com arquivos |
| `docs/fingering.md` | Algoritmo de digitação | Ao trabalhar em sugestões de cordas e casas |
| `docs/theory.md` | Algoritmos de teoria e vetores de teste | Ao trabalhar em `core/theory` |
| `docs/ui-spec.md` | Especificação da interface dos dois modos | Ao criar ou alterar qualquer tela |
| `docs/design-system.md` | Cores, fontes, glifos, contraste | Ao mexer em aparência |
| `docs/testing.md` | Estratégia de testes e fixtures | Antes de escrever código |
| `docs/vibecoding.md` | Fluxo de trabalho com agentes | Quando houver dúvida de processo |
| `docs/templates.md` | Modelos de tarefa, PR, ADR | Ao abrir ou fechar tarefa |
| `docs/adr/` | Decisões de arquitetura | Antes de mudar uma decisão |

## Regras de trabalho (obrigatórias)

1. **Uma tarefa por vez.** Siga o marco ativo em `docs/roadmap.md`. Não implemente funções de marcos futuros.
2. **Teste antes do código.** Cada função de `core/` nasce com teste em `tests/`.
3. **Núcleo puro.** Tudo em `src/core/` é TypeScript puro: sem React, sem DOM, sem rede, sem IndexedDB.
4. **Não altere o modelo de dados sem atualizar `docs/domain-model.md`** e criar um ADR se a decisão for estrutural.
5. **Afinação nunca fixa.** Nenhum código assume E A D G B E. Sempre receba um objeto `Tuning` (e o capo da trilha).
6. **Sem dependências novas sem justificativa.** Registre o motivo em `docs/adr/` antes. Prefira as já listadas em `docs/architecture.md`.
7. **Pequenas mudanças.** Um commit ou PR por tarefa, com mensagem descrevendo o marco e o critério atendido.
8. **Dúvida de decisão musical, visual ou de produto:** não escolha em silêncio. Implemente de forma configurável quando possível e registre em `docs/roadmap.md` (Pendências).
9. **Interface segue `docs/ui-spec.md`.** Se algo não estiver especificado, registre a pendência e pergunte. Não invente comportamento.
10. **Cores e fontes só por tokens** (`src/ui/styles/tokens.css`). Nenhum hexadecimal ou `font-family` solto em componentes. A única exceção é o gerador de cores de grau (`degreeColors`).
11. **Cor nunca é a única informação.** Siga a tabela da seção 6 de `docs/design-system.md` (número no grau, contorno, haste, sublinhado etc.).
12. **Símbolos musicais:** a partitura usa a Bravura pelo alphaTab; na interface, símbolos de pauta usam o componente `MusicGlyph`. **Cifras e rótulos são texto** na fonte da interface.
13. **Estado de visualização não é modelo.** Quebras de linha, fundo da partitura, seleção e prévias ficam fora de `Score` e fora da exportação.
14. **Atalhos** vêm de um registro único (`shortcuts.ts`); a ajuda lê dele.
15. **Acessibilidade nesta fase:** use elementos semânticos (`button`, `label`) e `aria-label` em ícones, que é barato. Navegação só por teclado e leitor de tela completos **não** fazem parte desta fase.

## Convenções de código
- TypeScript em modo `strict`. Sem `any` explícito; use `unknown` e valide.
- Nomes em inglês no código (`Note`, `Measure`, `fingering`). Textos da interface e documentação em português.
- Unidades explícitas: duração em **ticks** (PPQ = 480), tempo em BPM, altura em **número MIDI** (C4 = 60), classe de altura de 0 a 11 (C = 0).
- Funções puras sempre que possível. Estado mutável só nos stores da camada de estado.
- Erros de importação tipados (`ImportError` com código e posição), nunca `throw` de string.
- Estilos: variáveis CSS e CSS Modules (ADR-005), sem framework de CSS.
- Grupos de opção única na interface são texto com a opção ativa sublinhada (`OptionGroup`); chips só para tons, acordes e equivalentes.

## O que NÃO fazer
- Não criar backend, autenticação, nem chamadas a serviços externos em tempo de uso.
- Não carregar fontes, scripts ou imagens de rede: tudo vai no build (PWA offline).
- Não usar `localStorage` para dados de partitura (use IndexedDB via Dexie).
- Não reescrever o motor de renderização. Usar alphaTab para pauta e tablatura.
- Não gerar arquivos `.mscz`. Só MusicXML.
- Não assumir que o tom declarado num arquivo está correto. Tom é sugestão, não verdade.
- Não considerar MIDI como fonte de digitação: MIDI não tem cordas nem casas.
- Não tratar as fixtures como especificação: são amostras. Não as altere.
- Não exportar quebras de linha nem outro estado de visualização.

## Como validar uma mudança
1. `npm run check` (typecheck + lint + testes) sem erros.
2. Se mexeu em interface: `npm run dev`, conferir o marco ativo e a galeria `/dev/gallery` nos temas claro e escuro (e nos três fundos da partitura, quando aplicável).
3. Atualizar a documentação afetada e `docs/status.md` no mesmo PR.

## Definição de pronto
- Todos os critérios de aceite da tarefa e do marco atendidos.
- Testes escritos antes e passando; nenhum teste enfraquecido para passar.
- Nenhuma regra desta lista violada.
- Pendências novas registradas; ADR criado se houve decisão estrutural.
- Mudanças fora do escopo: nenhuma.
