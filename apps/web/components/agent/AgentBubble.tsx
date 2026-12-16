"use client";

import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { agentText as t } from "@/lib/i18n-suggest";
import { useAnnounce } from "@/components/ui/Announcer";
import { IconSparkle } from "@/components/ui/icons";
import { useHydrated } from "@/lib/useHydrated";
import { useAgentContext } from "./AgentContext";
import {
  DEFAULT_PLACE,
  DRAG_THRESHOLD,
  band,
  nearestSide,
  placeAfterDrop,
  placeAfterKey,
  readPlace,
  writePlace,
  type BubblePlace,
  type Side,
} from "./bubblePosition";

/**
 * The track of one side, measured on the bubble itself: its top edge in pixels
 * with `--agent-y` at 0 and at 1. The CSS owns the margins (top bar, phone's
 * bottom bar, the Início's "Novo" button, safe areas), so reading them back is
 * the only way to stay in step with it. Computed `top` resolves the calc
 * synchronously and nothing paints in between, so the probe never shows.
 */
function measureTrack(button: HTMLElement, side: Side): { top: number; bottom: number } {
  const previousSide = button.dataset.side;
  const previousY = button.style.getPropertyValue("--agent-y");
  button.dataset.side = side;
  button.style.setProperty("--agent-y", "0");
  const top = parseFloat(getComputedStyle(button).top);
  button.style.setProperty("--agent-y", "1");
  const bottom = parseFloat(getComputedStyle(button).top);
  if (previousSide) button.dataset.side = previousSide;
  button.style.setProperty("--agent-y", previousY);
  return { top, bottom };
}

/**
 * The conversation bubble (D-266): a round button on every authenticated
 * screen, shown only when the server says the agent answers here. A click (or
 * Enter) opens the panel. It can be dragged with mouse or touch and rests in
 * the edge nearest to where it was dropped, at that height; the arrow keys
 * switch the side and walk the edge. The place is kept on this device. Its places in the CSS keep it clear of the top bar, the
 * phone's bottom bar and the Início's "Novo" button.
 */
export function AgentBubble() {
  const agent = useAgentContext();
  const announce = useAnnounce();
  const hintId = useId();
  // D-282: the status can arrive from the server now, so the bubble waits for hydration
  // (`useHydrated`) and reads the stored place only in the browser, at its first render there.
  const hydrated = useHydrated();
  const [place, setPlace] = useState<BubblePlace>(() =>
    typeof window === "undefined" ? DEFAULT_PLACE : readPlace(),
  );
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; pointer: number } | null>(null);
  const suppressClick = useRef(false);

  if (!agent || !agent.enabled || !hydrated) return null;

  function moveTo(next: BubblePlace) {
    setPlace(next);
    writePlace(next);
    announce(t.moved(t.sides[next.side], t.bands[band(next.y)]));
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, moved: false, pointer: event.pointerId };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    state.moved = true;
    setOffset({ x: dx, y: dy });
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const state = drag.current;
    drag.current = null;
    setOffset(null);
    if (!state || !state.moved) return;
    const button = event.currentTarget;
    const side = nearestSide(event.clientX, window.innerWidth);
    const track = measureTrack(button, side);
    // The bubble's centre follows the pointer, offset by where it was grabbed.
    const rect = button.getBoundingClientRect();
    const centreY = rect.top + rect.height / 2;
    moveTo(
      placeAfterDrop(event.clientX, centreY, window.innerWidth, track.top, track.bottom, rect.height),
    );
  }

  function onClick() {
    // A drag ends with a click on the same button: that one does not open.
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    agent?.setOpen(true);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = placeAfterKey(place, event.key);
    if (!next) return;
    event.preventDefault();
    moveTo(next);
  }

  return (
    <>
      <button
        type="button"
        className="ds-agent-bubble"
        data-side={place.side}
        data-dragging={offset ? "true" : undefined}
        style={
          {
            "--agent-y": String(place.y),
            ...(offset ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : {}),
          } as CSSProperties
        }
        aria-label={t.bubble}
        aria-describedby={hintId}
        aria-haspopup="dialog"
        aria-expanded={agent.open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => {
          if (drag.current?.moved) suppressClick.current = true;
          onPointerUp(event);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setOffset(null);
        }}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <IconSparkle className="h-6 w-6" />
      </button>
      <span id={hintId} hidden>
        {t.bubbleHint}
      </span>
    </>
  );
}
