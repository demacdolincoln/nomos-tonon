import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

async function rules(code: string, filePath: string): Promise<(string | null)[]> {
  const [result] = await new ESLint().lintText(code, { filePath });
  return result?.messages.map((m) => m.ruleId) ?? [];
}

describe("pureza do núcleo (ADR-001)", () => {
  it.each(["react", "react-dom/client", "dexie", "../../ui/App", "../services/audio"])(
    "rejeita import de %s em src/core",
    async (source) => {
      const code = `import x from "${source}";\nexport default x;\n`;
      expect(await rules(code, "src/core/theory/probe.ts")).toContain("no-restricted-imports");
    },
    20_000,
  );

  it.each(["document", "window", "fetch", "indexedDB", "localStorage"])(
    "rejeita o global %s em src/core",
    async (name) => {
      const code = `export const x = ${name};\n`;
      expect(await rules(code, "src/core/probe.ts")).toContain("no-restricted-globals");
    },
    20_000,
  );

  it("permite React fora do núcleo", async () => {
    const code = `import x from "react";\nexport default x;\n`;
    expect(await rules(code, "src/ui/probe.ts")).not.toContain("no-restricted-imports");
  }, 20_000);
});
