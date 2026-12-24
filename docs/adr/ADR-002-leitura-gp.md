# ADR-002: Leitura de GP3–GP5

Status: proposta
Data: 2026-12-24

## Contexto

O M2 prevê importar GP3, GP4 e GP5 com trilhas, notas, afinação e capo por trilha, avisando sobre efeitos ignorados. O alphaTab (já dependência aprovada no ADR-008) lê GP3 a GP7, mas seu foco é renderização.

## Opções

1. Usar o parser do alphaTab para ler o GP e converter para `Score`, sem usar o renderizador.
2. Escrever um parser próprio de GP3–GP5.

## Decisão (a confirmar na tarefa 2.6)

Preferência inicial: opção 1, para não somar dependência nem manter um segundo parser de formato binário. A decisão final e as consequências de fidelidade ficam registradas aqui antes de codificar.

## Consequências

- Versões não suportadas devolvem `ImportError` tipado.
- Afinação e capo são lidos por trilha.
- Efeitos ignorados produzem avisos, nunca silêncio.

## Verificação

Fixtures GP3/GP4/GP5 somente leitura: importação sem exceção (ou `ImportError`), `assertValidScore` e avisos esperados. Fixtures reais são amostras, não especificação.
