import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guards the voice guide (D-274, docs/23-guia-de-voz.md) on what can be
 * measured: words the guide swaps out and the dash it bans. It reads the
 * dictionaries as text, so a new dictionary file is covered on arrival.
 */
const dir = __dirname;
const files = readdirSync(dir).filter((name) => /^i18n.*\.ts$/.test(name) && !name.endsWith(".test.ts"));

/** Source lines that can reach the screen: comments are dropped. */
function copyLines(name: string): { name: string; line: number; text: string }[] {
  const out: { name: string; line: number; text: string }[] = [];
  let inBlock = false;
  readFileSync(join(dir, name), "utf8")
    .split(/\r?\n/)
    .forEach((raw, index) => {
      const text = raw.trim();
      if (inBlock) {
        if (text.includes("*/")) inBlock = false;
        return;
      }
      if (text.startsWith("/*")) {
        if (!text.includes("*/")) inBlock = true;
        return;
      }
      if (text.startsWith("//") || text.startsWith("*")) return;
      out.push({ name, line: index + 1, text: raw.replace(/\s\/\/ .*$/, "") });
    });
  return out;
}

const lines = files.flatMap(copyLines);

/** Each entry: what the guide bans, and what it says to write instead. */
const BANNED: [RegExp, string][] = [
  [/servidor/i, "corte, ou diga \"o app\""],
  [/backend/i, "corte, ou diga \"o app\""],
  [/canônic/i, "unidade padrão"],
  [/determiníst/i, "corte, ou diga \"sem IA\""],
  [/proveni[êe]ncia/i, "origem"],
  [/[íi]ndice de m[ée]rito/i, "índice de desempenho"],
  [/classifica[çc][ãa]o/i, "ranking"],
  [/tente novamente/i, "Tente de novo"],
  [/executar a sele[çc][ãa]o/i, "ver os resultados"],
];

/** A dash inside a quoted label or a figure title, each one a deliberate case. */
const DASH_ALLOWED = 3;

describe("voice guide (D-274)", () => {
  it("finds the dictionaries", () => {
    expect(files).toContain("i18n.ts");
    expect(files.length).toBeGreaterThanOrEqual(19);
  });

  it.each(BANNED)("keeps %s out of the screen texts", (pattern, instead) => {
    const hits = lines.filter((entry) => pattern.test(entry.text)).map((entry) => `${entry.name}:${entry.line}`);
    expect(hits, `use: ${instead}`).toEqual([]);
  });

  it("does not use a spaced dash to join clauses", () => {
    const hits = lines.filter((entry) => / [—–] /.test(entry.text)).map((entry) => `${entry.name}:${entry.line}`);
    expect(hits.length, hits.join(", ")).toBeLessThanOrEqual(DASH_ALLOWED);
  });
});
