import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { screen } from "shadow-dom-testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ptBR } from "@/lib/i18n";
import { describeViolations, findA11yViolations } from "@/lib/testing/axe";
import { DidacticFigure, type FigureName } from "./DidacticFigure";

const t = ptBR.illustrations;
const NAMES = Object.keys(t.captions) as FigureName[];

let show: (visible: boolean) => void = () => {};
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

beforeEach(() => {
  play.mockClear();
  pause.mockClear();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);
  vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockReturnValue(false);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        show = (isIntersecting) =>
          act(() => callback([{ isIntersecting } as IntersectionObserverEntry], this as never));
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.theme;
});

const sources = (root: HTMLElement) =>
  [...root.querySelectorAll("source")].map((s) => s.getAttribute("src") ?? "");

describe("DidacticFigure (D-315)", () => {
  it.each(NAMES)("%s: diz que é ilustração, tem arquivos leves e passa no axe", async (name) => {
    for (const theme of ["light", "dark"]) {
      document.documentElement.dataset.theme = theme;
      const { container, unmount } = render(<DidacticFigure name={name} />);
      expect(container).toHaveTextContent("Ilustração, fora de escala");
      const files = [
        ...sources(container),
        ...[...container.querySelectorAll("video")].map((v) => v.getAttribute("poster") ?? ""),
      ];
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        const onDisk = path.join(process.cwd(), "public", file);
        expect(existsSync(onDisk), file).toBe(true);
        expect(statSync(onDisk).size, file).toBeLessThan(2_000_000);
      }
      const violations = await findA11yViolations(container);
      expect(violations, describeViolations(violations)).toEqual([]);
      unmount();
    }
  });

  it("toca só enquanto está na tela", () => {
    render(<DidacticFigure name="sanduiche" />);
    expect(play).not.toHaveBeenCalled();
    show(true);
    expect(play).toHaveBeenCalledTimes(1);
    pause.mockClear();
    show(false);
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it("para e volta pelo botão", async () => {
    render(<DidacticFigure name="metais" />);
    show(true);
    expect(play).toHaveBeenCalledTimes(3);
    pause.mockClear();
    await userEvent.click(screen.getByShadowRole("button", { name: t.pause }));
    expect(pause).toHaveBeenCalledTimes(3);
    expect(screen.getByShadowRole("button", { name: t.play })).toBeInTheDocument();
  });

  it("com movimento reduzido fica parada até o leitor pedir", async () => {
    document.documentElement.dataset.motion = "reduced";
    render(<DidacticFigure name="tracao" />);
    show(true);
    expect(play).not.toHaveBeenCalled();
    await userEvent.click(screen.getByShadowRole("button", { name: t.play }));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("usa o vídeo do tema", () => {
    document.documentElement.dataset.theme = "dark";
    const { container } = render(<DidacticFigure name="tracao" />);
    expect(sources(container)).toEqual(["/ilustracoes/tracao-escuro.webm", "/ilustracoes/tracao-escuro.mp4"]);
  });
});
