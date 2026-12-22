# Roadmap v2

Convenção: cada marco termina só quando todos os critérios passam e a documentação afetada é atualizada. Trabalhe apenas no marco ativo.

## Marcos

| Marco | Tarefa | Tamanho |
|---|---|---|
| M0 | Base do projeto | S |
| M1 | Modelo e importação MIDI | M |
| M2 | GP3–GP5 e afinação | M |
| M3 | Digitação sugerida | L |
| M4 | Exportação MusicXML | M |
| M5 | Shell e design system | M |
| M6 | Núcleo de teoria | L |
| M7 | Interface do modo teoria | L |
| M8 | Áudio básico | M |
| M9 | Renderização e seleção | L |
| M10 | Edição | L |
| M11 | Painéis do modo composição | L |
| M12 | Sugestões | L |
| M13 | Polimento e PWA | M |

### M0 — Base do projeto

- Criar o projeto web com TypeScript strict.
- Adicionar `npm run check` (typecheck, lint, testes).
- Criar a estrutura descrita em `architecture.md`.
- Criar `docs/status.md` pelo modelo.

**Aceite:** projeto inicializa, testes executam e `npm run check` passa.

### M1 — Modelo e importação MIDI

- Implementar modelo básico e importação MIDI.
- Testes de propriedade antes de regressões por valor exato.

**Aceite:** importar um MIDI (formato 0 ou 1) devolve partitura válida, com até duas vozes, sem cordas nem casas; percussão e notas sem fim geram avisos; arquivo inválido devolve `ImportError` tipado. Sem quantização (P8).

### M2 — GP3–GP5 e afinação

- ADR-002: alphaTab ou parser próprio.
- Importar GP3, GP4 e GP5.
- Tuning e capo por trilha.

### M3 — Digitação sugerida

- Implementar o algoritmo em `docs/fingering.md`.
- Recalcular quando a afinação mudar.
- Sinalizar posições manuais impossíveis sem alterá-las.

### M4 — Exportação MusicXML

- Exportar partitura válida para MuseScore.
- Não exportar quebras de linha ou estado de visualização.

### M5 — Shell e design system

- Empacotar Iosevka e Bravura.
- Implementar tema claro/escuro e tokens.
- Criar `/dev/gallery`.
- Testar contraste.

### M6 — Núcleo de teoria

- Implementar `core/theory` usando os vetores de `theory.md`.

### M7 — Interface do modo teoria

- Implementar a seção 4 de `ui-spec.md`.
- Testar interação e afinação.

### M8 — Áudio básico

- ADR-009.
- Escalas, acordes, progressões e prévias.

### M9 — Renderização e seleção

- Spike S1 antes da implementação.
- Integrar alphaTab e seleção de compassos.

### M10 — Edição

- Entrada pela pauta e tablatura.
- Vozes, oitavas, quebras de linha, rótulos e desfazer/refazer.

### M11 — Modo composição

- Painéis laterais, círculo, mídia, afinação e braço sincronizado.

### M12 — Sugestões

- ADR-011.
- Detecção de tom, acordes por compasso e próximos acordes.

### M13 — Polimento e PWA

- Offline, backup, desempenho e interface celular.

## Pendências

- [ ] **P1.** Rótulos de seção vão ao MusicXML ou ficam só no app? Padrão: só no app.
- [ ] **P2.** Efetivar uma sugestão grava cifra (`Annotation`) ou notas também? Padrão: só cifra.
- [ ] **P3.** Numeração de “3 notas por corda”: por altura ou pela tônica?
- [ ] **P4.** CAGED: janelas aproximadas ou formas reais derivadas?
- [ ] **P5.** Grafia enarmônica completa ou regra simplificada?
- [ ] **P6.** Tonalidade real de `song-of-storms.gp5`.
- [ ] **P7.** Preferência entre corda alta ou baixa em notas repetidas.
- [ ] **P8.** Quantização padrão para MIDI.
- [ ] **P9.** Capo no modo teoria: aplicar ao braço e formas?
