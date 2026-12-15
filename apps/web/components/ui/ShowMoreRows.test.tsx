import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ptBR } from "@/lib/i18n";
import { ShowMoreRows, useRowChunks } from "./ShowMoreRows";

const t = ptBR.ui;

function List({ total, chunk }: { total: number; chunk?: number }) {
  const rows = useRowChunks(total, chunk);
  return (
    <>
      <ul>
        {Array.from({ length: rows.shown }, (_, i) => (
          <li key={i}>linha {i}</li>
        ))}
      </ul>
      <ShowMoreRows shown={rows.shown} total={total} chunk={rows.chunk} onMore={rows.more} onAll={rows.all} />
    </>
  );
}

describe("listas longas por partes (D-280, C5)", () => {
  it("desenha a primeira parte, diz quantas faltam e traz mais ou todas", async () => {
    const user = userEvent.setup();
    render(<List total={250} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(100);
    expect(screen.getByText(t.rowsShown(100, 250))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.showMore(100) }));
    expect(screen.getAllByRole("listitem")).toHaveLength(200);
    // The last part offers only what is left.
    expect(screen.getByRole("button", { name: t.showMore(50) })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.showAll }));
    expect(screen.getAllByRole("listitem")).toHaveLength(250);
    expect(screen.queryByRole("button", { name: t.showAll })).not.toBeInTheDocument();
  });

  it("lista curta não ganha controle nenhum", () => {
    render(<List total={12} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
