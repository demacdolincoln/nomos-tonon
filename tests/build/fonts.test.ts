import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/ui/styles/tokens.css", "utf8");
const urls = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1] as string);

describe("fontes empacotadas (item 11.2, ADR-006)", () => {
  it("todo url() de fonte em tokens.css aponta para um arquivo existente em public/, com a mesma caixa", () => {
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith("/fonts/"), url).toBe(true);
      const dir = readdirSync("public/fonts");
      expect(dir, url).toContain(url.slice("/fonts/".length));
      expect(existsSync(`public${url}`), url).toBe(true);
    }
  });

  it("declara só Iosevka 400 e 500; Bravura fica com o alphaTab", () => {
    expect(css).not.toMatch(/font-family:\s*"Bravura"/);
    const faces = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]);
    expect(faces.map((f) => /font-weight:\s*(\d+)/.exec(f)?.[1])).toEqual(["400", "500"]);
  });

  it("public/fonts contém apenas os dois woff2 e a licença", () => {
    const files = readdirSync("public/fonts").filter((f) => f !== ".gitkeep").sort();
    expect(files).toEqual(["LICENSE-Iosevka.md", "iosevka-medium.woff2", "iosevka-regular.woff2"]);
  });
});
