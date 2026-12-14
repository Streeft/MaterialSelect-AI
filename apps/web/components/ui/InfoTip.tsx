"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { ptBR } from "@/lib/i18n";
import { trackUsage, usageName } from "@/lib/usage";
import { IconInfo } from "./icons";

const GAP = 6;
const MARGIN = 8;
const LEAVE_DELAY_MS = 150;
/** D-279: an "i" counts as read when it stays open this long, once per mount. */
const READ_AFTER_MS = 800;

type TopLayer = HTMLElement & { showPopover?: () => void; hidePopover?: () => void };

/**
 * D-272: the explanation of a thing, behind an "i" next to it.
 *
 * The screens said everything at once — a paragraph under each title, a
 * sentence under each field — and the usability test read that as noise. The
 * text is not thrown away: it moves into this hint, which opens on hover, on
 * focus and on a tap, so what stays on the screen is what one operates.
 *
 * The text is in the document the whole time (`sr-only` while closed) and the
 * button points at it with `aria-describedby`: a screen reader hears it on
 * focus without opening anything, and "find in page" still finds it. Open, the
 * same element becomes the bubble. It goes to the browser's top layer where
 * there is one (`popover="manual"`), so a card's `overflow` or a table's scroll
 * container cannot clip it; where there is not, it is a `fixed` box.
 *
 * WCAG 1.4.13: the pointer can travel from the "i" into the bubble (a short
 * grace on leave), Escape closes it without moving the pointer, and it stays
 * until one of those. A click pins it, which is also how a touch screen opens
 * it; a click outside lets it go.
 *
 * Never for what the reader must see to act safely — an error, a warning, the
 * "Dado de demonstração" seal, "Sugestão da IA, revise", an empty state.
 */
export function InfoTip({
  children,
  label,
  id: explicitId,
  className,
}: {
  /** The explanation. Prose; a link inside is reachable once the bubble is open. */
  children: ReactNode;
  /**
   * What the explanation is about. Written as `data-about`, and on purpose not
   * in the button's name: the name is always "Mais informações" and the text
   * itself is its description, so "Densidade" keeps naming one thing on the
   * screen — the field — for a screen reader's list and for `getByLabel`.
   */
  label?: string;
  /** The text's id, when something else (a field) also points at it with `aria-describedby`. */
  id?: string;
  className?: string;
}) {
  const generated = useId();
  const id = explicitId ?? generated;
  const [open, setOpen] = useState(false);
  const pinned = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);

  const cancelLeave = useCallback(() => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  }, []);

  const close = useCallback(() => {
    cancelLeave();
    pinned.current = false;
    setOpen(false);
  }, [cancelLeave]);

  useEffect(() => cancelLeave, [cancelLeave]);

  // D-279 (D2 of the UX plan): count an "i" that stayed open to be read, by its
  // label and screen, never who. A pointer passing over it does not count.
  const counted = useRef(false);
  useEffect(() => {
    if (!open || counted.current) return;
    const timer = setTimeout(() => {
      counted.current = true;
      trackUsage("info_open", usageName(label));
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [open, label]);

  // Open: lift the bubble to the top layer and put it by the button, inside the window.
  useLayoutEffect(() => {
    if (!open) return;
    const bubble = bubbleRef.current as TopLayer | null;
    const button = buttonRef.current;
    if (!bubble || !button) return;
    let lifted = false;
    try {
      if (typeof bubble.showPopover === "function") {
        bubble.setAttribute("popover", "manual");
        bubble.showPopover();
        lifted = true;
      }
    } catch {
      bubble.removeAttribute("popover");
    }
    const place = () => {
      const anchor = button.getBoundingClientRect();
      const width = bubble.offsetWidth;
      const height = bubble.offsetHeight;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      let left = anchor.left + anchor.width / 2 - width / 2;
      left = Math.max(MARGIN, Math.min(left, viewportWidth - width - MARGIN));
      const below = anchor.bottom + GAP;
      const above = anchor.top - GAP - height;
      const top = below + height + MARGIN <= viewportHeight || above < MARGIN ? below : above;
      bubble.style.left = `${Math.round(left)}px`;
      bubble.style.top = `${Math.round(top)}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      bubble.style.left = "";
      bubble.style.top = "";
      if (lifted) {
        try {
          bubble.hidePopover?.();
        } catch {
          // Already out of the top layer (the element was removed while open).
        }
        bubble.removeAttribute("popover");
      }
    };
  }, [open]);

  // Open: Escape closes it, and so does a press anywhere else.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Held open on purpose (pinned, or the focus is on it): this Escape is the
      // hint's, not the dialog's behind it. `preventDefault` is for a native
      // `<dialog>`, whose own Escape is a default action and not a listener.
      if (pinned.current || wrapRef.current?.contains(document.activeElement)) {
        event.stopPropagation();
        event.preventDefault();
      }
      close();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current?.contains(event.target as Node)) return;
      close();
    };
    // On `window`, a step before `document`: a dialog's focus trap listens there
    // in the capture phase too, and was registered first.
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open, close]);

  function onPointerEnter(event: ReactPointerEvent) {
    // A finger has no hover: its tap is the click below.
    if (event.pointerType === "touch") return;
    cancelLeave();
    setOpen(true);
  }

  function onPointerLeave(event: ReactPointerEvent) {
    if (event.pointerType === "touch" || pinned.current) return;
    cancelLeave();
    leaveTimer.current = setTimeout(() => {
      if (wrapRef.current?.contains(document.activeElement)) return;
      setOpen(false);
    }, LEAVE_DELAY_MS);
  }

  function onClick() {
    cancelLeave();
    if (pinned.current) {
      close();
      return;
    }
    pinned.current = true;
    setOpen(true);
  }

  return (
    <span
      ref={wrapRef}
      className={cn("ds-info-tip-wrap", className)}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={() => {
        cancelLeave();
        setOpen(true);
      }}
      onBlur={(event) => {
        if (pinned.current) return;
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="ds-info-tip touch-target"
        aria-label={ptBR.ui.info}
        data-about={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={onClick}
      >
        <IconInfo className="h-4 w-4" />
      </button>
      <span
        ref={bubbleRef}
        id={id}
        role="tooltip"
        className={open ? "ds-info-tip-bubble text-caption" : "sr-only"}
      >
        {children}
      </span>
    </span>
  );
}
