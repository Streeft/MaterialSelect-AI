import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AMBIENCE_STORAGE_KEY } from "@/lib/ambience";
import { APPEARANCE_STORAGE_KEY } from "@/lib/appearance";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { SectionTheme } from "./SectionTheme";

vi.mock("next/navigation", () => ({ usePathname: () => "/app" }));

const root = document.documentElement;

afterEach(() => {
  window.localStorage.clear();
  for (const key of Object.keys(root.dataset)) delete root.dataset[key];
});

describe("SectionTheme (D-317)", () => {
  it("puts the reader's choices back on a document React drew again", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    window.localStorage.setItem(AMBIENCE_STORAGE_KEY, "oficina");
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ contrast: "high" }));
    render(<SectionTheme />);
    expect(root.dataset).toMatchObject({ theme: "dark", ambience: "oficina", contrast: "high", rail: "light" });
  });

  it("leaves alone what the first scripts already wrote", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    root.dataset.theme = "light";
    render(<SectionTheme />);
    expect(root.dataset.theme).toBe("light");
  });

  it("keeps the first scripts out of <head>, where webpack deletes nodes while React reads them", () => {
    const layout = readFileSync(path.join(process.cwd(), "app/layout.tsx"), "utf8");
    expect(layout).not.toMatch(/^\s*<head>/m);
    const body = layout.slice(layout.indexOf("<body>"));
    for (const script of ["THEME", "APPEARANCE", "AMBIENCE"]) {
      const at = body.indexOf(`${script}_BOOTSTRAP_SCRIPT`);
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(body.indexOf("<SectionTheme"));
    }
  });
});
