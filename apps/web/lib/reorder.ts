"use client";

import { useState, type DragEvent } from "react";

/**
 * Reordering a short list by dragging (D-298): the parts of a project and the items of one
 * compartment of the tray. HTML5 native, as the tray's own dragging: no library.
 *
 * The hook only says "this one goes to that place"; the caller asks the server, which renumbers
 * the list and answers it whole. Dragging is never the only way (D-146, D-206): every row that
 * uses this also has "Subir" and "Descer" in its menu.
 *
 * `scope` keeps two lists apart: a drag that starts in one is not accepted by the other.
 */
export function useReorder(scope: string, onMove: (id: number, place: number) => void) {
  const type = `application/x-msai-order-${scope}`;
  const [overId, setOverId] = useState<number | null>(null);
  const mine = (event: DragEvent<HTMLElement>) => Array.from(event.dataTransfer.types).includes(type);
  return {
    /** What is grabbed. */
    handle: (id: number) => ({
      draggable: true,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(type, String(id));
      },
      onDragEnd: () => setOverId(null),
    }),
    /** The row that says where it lands: at that row's own place. */
    row: (id: number, place: number) => ({
      "data-order-over": overId === id || undefined,
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (!mine(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOverId(id);
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOverId(null);
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (!mine(event)) return;
        event.preventDefault();
        setOverId(null);
        const moved = Number(event.dataTransfer.getData(type));
        if (Number.isInteger(moved) && moved > 0 && moved !== id) onMove(moved, place);
      },
    }),
  };
}
