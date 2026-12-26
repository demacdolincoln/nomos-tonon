/**
 * src/state — stores de projeto, seleção, visualização e preferências.
 * Cada store opera sobre o IndexedDB nativo (via src/services/storage).
 * O tipo ViewState e as stores de seleção e preferências foram adicionados
 * nesta migração (roadmap item 2.2 / ADR-003, ADR-010).
 */
export * from "./viewStore";
export * from "./selectionStore";
export * from "./preferencesStore";
export { useStore } from "./useStore";