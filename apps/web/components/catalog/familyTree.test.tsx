import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FamilyTree } from "@/components/catalog/FamilyTree";
import { ptBR } from "@/lib/i18n";
import { describeViolations, findA11yViolations } from "@/lib/testing/axe";
import type { MaterialClass } from "@/lib/types";

const t = ptBR.catalog.tree;

const node = (id: number, slug: string, name: string, parent_id: number | null): MaterialClass => ({
  id,
  slug,
  name,
  parent_id,
  description: null,
  material_count: 0,
});
const classes = [
  node(1, "metais", "Metais", null),
  node(2, "ligas-leves", "Ligas leves", 1),
  node(3, "ceramicas", "Cerâmicas", null),
];

function show(active = "", activeSubclass = "") {
  const onPick = vi.fn();
  const view = render(
    <FamilyTree
      classes={classes}
      counts={{ metais: 1200, "ligas-leves": 30 }}
      subclassCounts={{ "Aço-carbono": 24 }}
      active={active}
      activeSubclass={activeSubclass}
      onPick={onPick}
    />,
  );
  return { onPick, ...view };
}

describe("FamilyTree (D-310)", () => {
  it("lists every family with the server's count, a true zero included", () => {
    show();
    expect(screen.getByRole("button", { name: /^Metais/ })).toHaveTextContent("1.200");
    expect(screen.getByRole("button", { name: /^Cerâmicas/ })).toHaveTextContent("0");
    expect(screen.getByRole("button", { name: t.all })).toHaveAttribute("aria-pressed", "true");
  });

  it("filters by a family, and by a subclass inside it", async () => {
    const user = userEvent.setup();
    const { onPick } = show("metais");
    await user.click(screen.getByRole("button", { name: /^Cerâmicas/ }));
    expect(onPick).toHaveBeenLastCalledWith("ceramicas", "");
    await user.click(screen.getByRole("button", { name: /^Aço-carbono/ }));
    expect(onPick).toHaveBeenLastCalledWith("metais", "Aço-carbono");
    await user.click(screen.getByRole("button", { name: t.all }));
    expect(onPick).toHaveBeenLastCalledWith("", "");
  });

  it("clicking the chosen subclass again goes back to the whole family", async () => {
    const { onPick } = show("metais", "Aço-carbono");
    await userEvent.setup().click(screen.getByRole("button", { name: /^Aço-carbono/ }));
    expect(onPick).toHaveBeenLastCalledWith("metais", "");
  });

  it("opens the chosen branch by itself and keeps the door to the family's page", () => {
    show("ligas-leves");
    expect(screen.getByRole("button", { name: t.fold("Metais") })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /Ligas leves/ })).toHaveAttribute("href", "/app/catalogo/ligas-leves");
  });

  it("folds and unfolds without changing the filter", async () => {
    const user = userEvent.setup();
    const { onPick } = show();
    expect(screen.queryByRole("button", { name: /^Ligas leves/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: t.fold("Metais") }));
    expect(screen.getByRole("button", { name: /^Ligas leves/ })).toBeInTheDocument();
    expect(onPick).not.toHaveBeenCalled();
  });

  it("has no accessibility violations", async () => {
    const { container } = show("metais");
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toEqual([]);
  });
});
