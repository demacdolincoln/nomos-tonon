/**
 * src/state — stores de visualização, seleção efêmera e preferências.
 *
 * O estado visual fica separado do `Score` (ADR-003, ADR-010, item 2.2):
 * - `viewStore`: fundo da partitura em IndexedDB (`ViewState`);
 * - `selectionStore`: seleção de compassos/notas em memória (nunca exportada);
 * - `preferencesStore`: tema, afinação, capo e "salvar no navegador" em IndexedDB.
 */
export * from "./viewStore";
export * from "./selectionStore";
export * from "./preferencesStore";
