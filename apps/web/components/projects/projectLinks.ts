import { blankComponent, type ComponentDraft } from "@/app/app/eco/ecoBrief";
import { encodeUrlJson } from "@/lib/urlCodecs";
import type { AssemblyPart, DefaultsResult } from "@/lib/types";

/** The Eco Audit takes this many components in one product (`isComponentList`). */
const MAX_COMPONENTS = 50;

/**
 * The project as the product of an Eco Audit (D-298): one component per part that has a material,
 * with the mass and the quantity the reader declared. A part with no material is left out — the
 * Eco screen would otherwise show the first material of the catalogue in its place — and the page
 * says how many were. A mass not declared goes blank, and the Eco screen asks for it.
 *
 * `null` when no part has a material: there is nothing to audit yet.
 */
export function ecoHref(parts: AssemblyPart[], defaults: DefaultsResult["eco"]): string | null {
  const components: ComponentDraft[] = parts
    .filter((part) => part.material !== null)
    .slice(0, MAX_COMPONENTS)
    .map((part) => ({
      ...blankComponent(defaults),
      name: part.name,
      material: String(part.material!.id),
      mass: part.unit_mass === null ? "" : String(part.unit_mass),
      quantity: String(part.quantity),
    }));
  if (components.length === 0) return null;
  return `/app/eco?componentes=${encodeUrlJson(components)}`;
}

/** One part as the brief of the cost estimate. The batch is not the part's quantity: it stays the reader's. */
export function costHref(part: AssemblyPart): string | null {
  if (!part.material) return null;
  const params = new URLSearchParams({ material: String(part.material.id) });
  if (part.unit_mass !== null) params.set("massa", String(part.unit_mass));
  return `/app/custo?${params.toString()}`;
}
