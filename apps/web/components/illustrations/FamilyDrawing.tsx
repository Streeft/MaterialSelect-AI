import { cn } from "@/lib/cn";
import { FAMILY_DRAWINGS, type DrawingRole, type DrawnFamily } from "@/lib/familyDrawings";
import { ptBR } from "@/lib/i18n";

const t = ptBR.illustrations;

const ROLE: Record<DrawingRole, string> = {
  surface: "fill-surface-sunken",
  tint: "fill-brand-100",
  fine: "fill-none stroke-ink-subtle opacity-60 [stroke-width:0.8]",
  line: "fill-none stroke-ink-muted [stroke-width:1.4]",
  hole: "fill-surface stroke-ink-muted",
  strong: "fill-none stroke-brand-600 [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:3]",
  fibre: "fill-brand-600 opacity-75",
};

export function isDrawnFamily(slug: string): slug is DrawnFamily {
  return Object.hasOwn(FAMILY_DRAWINGS, slug);
}

/**
 * How a family is built inside, drawn (D-323). It explains and never measures: no value, no
 * scale. A family without a drawing shows nothing, and never another family's picture.
 */
export function FamilyDrawing({ slug, className }: { slug: string; className?: string }) {
  if (!isDrawnFamily(slug)) return null;
  const { alt, caption } = t.families[slug];
  return (
    <figure className={cn("flex w-full max-w-md flex-col gap-1.5", className)}>
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={alt}
        className="h-auto w-full rounded-card border border-line"
      >
        {FAMILY_DRAWINGS[slug].map(([role, d], i) => (
          <path key={i} d={d} className={ROLE[role]} />
        ))}
      </svg>
      <figcaption className="text-support text-ink-muted">
        {caption} {t.familyNote}
      </figcaption>
    </figure>
  );
}
