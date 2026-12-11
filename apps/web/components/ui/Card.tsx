import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

/**
 * A header's action slot, in one place because both headers use it.
 *
 * `shrink-0` prevents a long title from squeezing controls into two-letter columns.
 * Alone it also let controls push the document past viewport: at 375px the three
 * catalog export links stretched the page to 389px and every route inherited sideways
 * scroll. `max-w-full` limits the slot to its line and `flex-wrap` gives children
 * a second row.
 */
const ACTIONS = "flex max-w-full shrink-0 flex-wrap items-center gap-2";

/**
 * The ceiling of staggered entry. From the seventh item onward everything enters
 * together: past that the screen takes longer to settle than the reader takes to
 * look, and animation shifts from explanation to waiting.
 */
const STAGGER_LIMIT = 6;
const STAGGER_STEP = 40;

/**
 * A raised panel. The default container for everything that isn't prose.
 *
 * D-78: this renders `.msds-card` (MSDS's raised-panel styling — see
 * `lib/msds/msds.css`) on the app's own markup rather than delegating to
 * MSDS's `Card` component function. MSDS's `Card` hardcodes a `<div>` with no
 * polymorphic `as` — `components/selection/ConstraintEditor.tsx` renders
 * `<Card as="fieldset">`, a semantic requirement (grouping form controls), not
 * a cosmetic one, that a fixed `<div>` cannot satisfy. `riseIndex`'s stagger
 * is this app's own animation (`rise` + inline `animationDelay`, in
 * `globals.css`), independent of MSDS and kept as-is.
 */
export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  className?: string;
  children?: ReactNode;
  /**
   * The card's position in a grid, when the grid should enter staggered.
   * Omit for a lone card: a single element rising alone explains nothing,
   * just arrives late.
   */
  riseIndex?: number;
}

export function Card({
  as: Tag = "div",
  className,
  children,
  riseIndex,
  style,
  ...rest
}: CardProps) {
  const staggered = riseIndex != null && riseIndex < STAGGER_LIMIT;
  const mergedStyle = staggered
    ? { animationDelay: `${riseIndex * STAGGER_STEP}ms`, ...style }
    : style;
  return (
    <Tag
      className={cn("msds-card", riseIndex != null && "rise", className)}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * The frame of an entire route: larger radius, so the screen reads as its own
 * surface, not a giant card.
 *
 * Exists for each route's shell — the `<main>` and what surrounds it —
 * and is the only place `rounded-panel` appears.
 */
export function PanelShell({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("overflow-hidden rounded-panel bg-surface", className)}>{children}</div>
  );
}

export function CardHeader({
  title,
  description,
  info,
  actions,
  className,
  headingLevel = 3,
}: {
  title: ReactNode;
  /** A line under the title that is data. An explanation goes in `info`. */
  description?: ReactNode;
  /** D-272: what this card is for, behind the "i" by its title. */
  info?: ReactNode;
  /** Controls of this card, not the page. */
  actions?: ReactNode;
  className?: string;
  /**
   * Where this card falls in the document outline. Default `h3`, because a card
   * normally lives inside a `Section` (`h2`); a card placed directly
   * under the page title must say `2`, or the outline skips a level and the
   * page becomes non-navigable by heading.
   */
  headingLevel?: 2 | 3 | 4;
}) {
  const Heading = `h${headingLevel}` as ElementType;
  return (
    <div
      className={cn(
        "msds-card-header flex flex-wrap items-start justify-between gap-3",
        className,
      )}
    >
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1">
          <Heading className="msds-card-title min-w-0">{title}</Heading>
          {info ? <InfoTip label={typeof title === "string" ? title : undefined}>{info}</InfoTip> : null}
        </div>
        {description ? <p className="msds-card-desc max-w-prose">{description}</p> : null}
      </div>
      {actions ? <div className={ACTIONS}>{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("msds-card-body", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "msds-card-footer flex flex-wrap items-center justify-end gap-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * A titled page region with stable anchor.
 *
 * The results screen is long and referenced in class ("look at the funnel"), so
 * every block needs a linkable id — and a real heading, so the
 * document outline matches what the eye sees.
 *
 * `min-w-0` because a section is almost always a grid or flex item, and such an item
 * assumes `min-width: auto`: refuses to shrink below its widest child.
 * A wide table then pushes the entire page past viewport
 * instead of scrolling in its own box.
 */
export function Section({
  id,
  title,
  description,
  info,
  actions,
  className,
  headingLevel = 2,
  children,
}: {
  id?: string;
  title: ReactNode;
  /** A line under the title that is data (a total, a scope). An explanation goes in `info`. */
  description?: ReactNode;
  /** D-272: what this region is for, behind the "i" by its title. */
  info?: ReactNode;
  actions?: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
  children: ReactNode;
}) {
  const Heading = (headingLevel === 2 ? "h2" : "h3") as ElementType;
  return (
    <section id={id} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1">
            <Heading
              className={cn(
                "min-w-0 font-semibold text-ink",
                headingLevel === 2 ? "text-lg" : "text-base",
              )}
            >
              {title}
            </Heading>
            {info ? <InfoTip label={typeof title === "string" ? title : undefined}>{info}</InfoTip> : null}
          </div>
          {description ? (
            <p className="mt-0.5 max-w-prose text-body text-ink-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className={ACTIONS}>{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * One numbered step of a tool screen (D-80): a card whose title is the page's
 * `h2`, with its action — when it has one — in the footer, where the eye
 * lands after the last field. Every calculator screen (dimensionar, custo,
 * eco, baterias, sintetizar) is a short sequence of these beside or above a
 * result card, so the screen reads as structure instead of loose fields on
 * the page background.
 */
export function StepCard({
  title,
  description,
  info,
  actions,
  footer,
  className,
  bodyClassName,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** D-272: what this step asks for, behind the "i" by its title. */
  info?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader headingLevel={2} title={title} description={description} info={info} actions={actions} />
      <CardBody className={bodyClassName ?? "flex flex-col gap-4"}>{children}</CardBody>
      {footer ? <CardFooter className="justify-start">{footer}</CardFooter> : null}
    </Card>
  );
}
