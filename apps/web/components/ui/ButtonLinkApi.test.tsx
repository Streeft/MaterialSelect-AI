import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ButtonLink } from "./Button";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href} data-router>
      {children}
    </a>
  ),
}));

describe("ButtonLink (D-317)", () => {
  it.each(["/api/auth/google/login", "https://materialselect.com.br/api/auth/google/login"])(
    "is a plain anchor for the API address %s, never prefetched as a screen",
    (href) => {
      render(<ButtonLink href={href}>Entrar</ButtonLink>);
      expect(screen.getByRole("link")).not.toHaveAttribute("data-router");
    },
  );

  it("is a router link for a screen", () => {
    render(<ButtonLink href="/app/selecao">Começar</ButtonLink>);
    expect(screen.getByRole("link")).toHaveAttribute("data-router");
  });
});
