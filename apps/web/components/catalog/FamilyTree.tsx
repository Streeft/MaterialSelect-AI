"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { ptBR } from "@/lib/i18n";
import { ancestorSlugs, roots } from "@/lib/taxonomy";
import type { MaterialClass } from "@/lib/types";
import { InfoTip } from "@/components/ui";
import { IconArrowRight, IconChevronRight } from "@/components/ui/icons";

const t = ptBR.catalog.tree;

/** Read by the CSS only where the families are drawn as a tree. */
const indent = (depth: number) => ({ "--depth": depth }) as CSSProperties;

/**
 * D-310: the families as a tree beside the list, the way a data catalogue
 * browses its schemas. A name filters the list in place (the same address the
 * "Classe" chip writes); the chosen branch opens to its folders and subclasses
 * and keeps the door to the family's own page (P1-4). Every count is the
 * server's (D-217), for the current text and the other chips.
 *
 * One markup for both widths: where the block is narrow the CSS lays the
 * families in one row that scrolls sideways, with the list right under it.
 */
export function FamilyTree({
  classes,
  counts,
  subclassCounts,
  active,
  activeSubclass,
  onPick,
}: {
  classes: readonly MaterialClass[];
  /** Per class slug, the class and everything under it. `null` while they load. */
  counts: Record<string, number> | null;
  /** The subclasses of the current result. */
  subclassCounts: Record<string, number> | null;
  /** The class the list is filtered by; empty for the whole catalogue. */
  active: string;
  activeSubclass: string;
  onPick: (classe: string, subclasse: string) => void;
}) {
  const nodes = [...classes];
  const path = active ? ancestorSlugs(active, nodes) : [];
  // What the reader opened or closed by hand; the chosen branch is open by itself.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  function branch(node: MaterialClass, depth: number) {
    const children = nodes.filter((n) => n.parent_id === node.id);
    const subclasses =
      node.slug === active && subclassCounts
        ? Object.entries(subclassCounts).sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
        : [];
    const foldable = children.length > 0 || subclasses.length > 0;
    const open = foldable && (toggled[node.slug] ?? path.includes(node.slug));
    const count = counts ? (counts[node.slug] ?? 0) : null;
    return (
      <li key={node.slug} style={indent(depth)}>
        <div className="ds-tree-row">
          {foldable ? (
            <button
              type="button"
              className="ds-tree-fold"
              aria-expanded={open}
              aria-label={t.fold(node.name)}
              onClick={() => setToggled((current) => ({ ...current, [node.slug]: !open }))}
            >
              <IconChevronRight aria-hidden className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")} />
            </button>
          ) : (
            <span aria-hidden className="ds-tree-fold" />
          )}
          <button
            type="button"
            className="ds-tree-name"
            aria-pressed={active === node.slug && !activeSubclass}
            onClick={() => onPick(node.slug, "")}
          >
            <span className="ds-tree-label">{node.name}</span>
            {count === null ? null : <span className="ds-tree-count">{count.toLocaleString("pt-BR")}</span>}
          </button>
        </div>
        {node.slug === active ? (
          <Link href={`/app/catalogo/${node.slug}`} className="ds-tree-page">
            {t.openPage}
            <span className="sr-only">: {node.name}</span>
            <IconArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        ) : null}
        {open ? (
          <ul>
            {children.map((child) => branch(child, depth + 1))}
            {subclasses.map(([name, n]) => (
              <li key={name} style={indent(depth + 1)}>
                <div className="ds-tree-row">
                  <span aria-hidden className="ds-tree-fold" />
                  <button
                    type="button"
                    className="ds-tree-name"
                    aria-pressed={activeSubclass === name}
                    onClick={() => onPick(node.slug, activeSubclass === name ? "" : name)}
                  >
                    <span className="ds-tree-label">{name}</span>
                    <span className="ds-tree-count">{n.toLocaleString("pt-BR")}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <nav id="familias" aria-label={ptBR.family.families} className="ds-tree">
      <div className="ds-tree-title">
        <h2 className="text-body font-semibold text-ink">{ptBR.family.families}</h2>
        <InfoTip label={ptBR.family.families}>{ptBR.catalog.browseHint}</InfoTip>
      </div>
      <ul className="ds-tree-list">
        <li>
          <div className="ds-tree-row">
            <span aria-hidden className="ds-tree-fold" />
            <button type="button" className="ds-tree-name" aria-pressed={!active} onClick={() => onPick("", "")}>
              <span className="ds-tree-label">{t.all}</span>
            </button>
          </div>
        </li>
        {roots(nodes).map((family) => branch(family, 0))}
      </ul>
    </nav>
  );
}
