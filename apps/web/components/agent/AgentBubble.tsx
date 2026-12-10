"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { agentText as t } from "@/lib/i18n-suggest";
import { useAnnounce } from "@/components/ui/Announcer";
import { IconSparkle } from "@/components/ui/icons";
import { useAgentContext } from "./AgentContext";
import {
  DEFAULT_CORNER,
  DRAG_THRESHOLD,
  cornerAfterKey,
  nearestCorner,
  readCorner,
  writeCorner,
  type Corner,
} from "./bubblePosition";

/**
 * The conversation bubble (D-266): a round button on every authenticated
 * screen, shown only when the server says the agent answers here. A click (or
 * Enter) opens the panel. It can be dragged with mouse or touch and rests in
 * the nearest corner; the arrow keys move it between corners. The corner is
 * kept on this device. Its places in the CSS keep it clear of the top bar, the
 * phone's bottom bar and the Início's "Novo" button.
 */
export function AgentBubble() {
  const agent = useAgentContext();
  const announce = useAnnounce();
  const hintId = useId();
  // The bubble draws only after the status query answered, in the browser, so
  // reading the stored corner at the first render cannot mismatch the server's HTML.
  const [corner, setCorner] = useState<Corner>(() =>
    typeof window === "undefined" ? DEFAULT_CORNER : readCorner(),
  );
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; pointer: number } | null>(null);
  const suppressClick = useRef(false);

  if (!agent || !agent.enabled) return null;

  function place(next: Corner) {
    setCorner(next);
    writeCorner(next);
    announce(t.moved(t.corners[next]));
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
    place(nearestCorner(event.clientX, event.clientY, window.innerWidth, window.innerHeight));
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
    const next = cornerAfterKey(corner, event.key);
    if (!next) return;
    event.preventDefault();
    place(next);
  }

  return (
    <>
      <button
        type="button"
        className="ds-agent-bubble"
        data-corner={corner}
        data-dragging={offset ? "true" : undefined}
        style={offset ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined}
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
