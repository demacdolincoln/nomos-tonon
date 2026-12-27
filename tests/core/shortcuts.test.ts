import { describe, expect, it } from "vitest";
import { SHORTCUTS, type Shortcut } from "../../src/ui/shared/shortcuts";

const byMode = (mode: Shortcut["mode"]) =>
  Object.values(SHORTCUTS).filter((s) => s.mode === mode || s.mode === "Ambos");

describe("registro de atalhos (shortcuts.ts)", () => {
  it("contém todos os atalhos do modo Composição do ui-spec §6", () => {
    const comp = byMode("Composição");
    const labels = comp.map((s) => s.label);
    expect(labels).toContain("Espaço"); // play
    expect(labels).toContain("1"); // voz 1
    expect(labels).toContain("2"); // voz 2
    expect(labels).toContain("↑"); // trocar corda
    expect(labels).toContain("↓"); // trocar corda
    expect(labels).toContain("Ctrl+Enter"); // quebra de linha
    expect(labels).toContain("R"); // rótulo
    expect(labels).toContain("Enter"); // efetivar
    expect(labels).toContain("Esc"); // descartar / limpar seleção
    expect(labels).toContain("Ctrl+Z"); // desfazer
    expect(labels).toContain("Ctrl+Shift+Z"); // refazer
    expect(labels).toContain("Delete"); // apagar nota
  });

  it("contém atalhos do modo Teoria (1–7) e dos modos Ambos (setas)", () => {
    const teoria = byMode("Teoria");
    const teoriaLabels = teoria.map((s) => s.label);
    expect(teoriaLabels).toContain("1");
    expect(teoriaLabels).toContain("2");
    expect(teoriaLabels).toContain("3");
    expect(teoriaLabels).toContain("4");
    expect(teoriaLabels).toContain("5");
    expect(teoriaLabels).toContain("6");
    expect(teoriaLabels).toContain("7");

    const ambos = byMode("Ambos");
    expect(ambos.map((s) => s.label)).toContain("←");
    expect(ambos.map((s) => s.label)).toContain("→");
  });

  it("todo atalho tem code, label e action preenchidos", () => {
    for (const s of Object.values(SHORTCUTS)) {
      expect(s.code).toBeTruthy();
      expect(s.label).toBeTruthy();
      expect(s.action).toBeTruthy();
      expect(["Composição", "Teoria", "Ambos"]).toContain(s.mode);
    }
  });

  it("não há chaves duplicadas nem labels conflitantes dentro de um mesmo modo", () => {
    const labelsPorModo: Record<string, string[]> = {};
    for (const s of Object.values(SHORTCUTS)) {
      const modo = s.mode === "Ambos" ? ["Composição", "Teoria"] : [s.mode];
      for (const m of modo) {
        (labelsPorModo[m] ??= []).push(s.label);
      }
    }
    for (const labels of Object.values(labelsPorModo)) {
      const unicos = new Set(labels);
      expect(unicos.size).toBe(labels.length);
    }
  });
});
