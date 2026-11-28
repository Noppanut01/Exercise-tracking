"use client";

import { useCallback, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { Icon } from "./Icon";

/**
 * Drag-and-keyboard reordering for a vertical list.
 * Register each row with `rowRef(i)` and spread `handleProps(i, name)` onto a ReorderHandle.
 * Drag only from the handle so touch scrolling still works.
 */
export function useReorder(count: number, onMove: (from: number, to: number) => void) {
  const rows = useRef<(HTMLElement | null)[]>([]);
  const [drag, setDrag] = useState<{ from: number; over: number; keyboard: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");

  const rowRef = useCallback(
    (i: number) => (el: HTMLElement | null) => {
      rows.current[i] = el;
    },
    []
  );

  /** Index the pointer is over, from row midpoints. */
  const indexAt = (y: number) => {
    let idx = 0;
    rows.current.slice(0, count).forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (y > r.top + r.height / 2) idx = i;
    });
    return idx;
  };

  const finish = (from: number, to: number) => {
    setDrag(null);
    if (from === to) return;
    onMove(from, to);
    setAnnounce(`Moved to position ${to + 1} of ${count}`);
  };

  const handleProps = (i: number, name: string) => ({
    "aria-label": `Reorder ${name}, position ${i + 1} of ${count}`,
    grabbing: drag?.from === i,
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ from: i, over: i, keyboard: false });
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (!drag || drag.keyboard || drag.from !== i) return;
      const over = indexAt(e.clientY);
      if (over !== drag.over) setDrag({ ...drag, over });
    },
    onPointerUp: () => {
      if (drag && !drag.keyboard && drag.from === i) finish(drag.from, drag.over);
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (drag?.keyboard) finish(drag.from, drag.over);
        else {
          setDrag({ from: i, over: i, keyboard: true });
          setAnnounce(`Picked up ${name}. Use the arrow keys to move, Space to drop.`);
        }
      } else if (drag?.keyboard && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const over = Math.min(count - 1, Math.max(0, drag.over + (e.key === "ArrowUp" ? -1 : 1)));
        setDrag({ ...drag, over });
        setAnnounce(`Position ${over + 1} of ${count}`);
      } else if (drag?.keyboard && e.key === "Escape") {
        e.preventDefault();
        setDrag(null);
        setAnnounce("Move cancelled");
      }
    },
    onBlur: () => {
      if (drag?.keyboard) setDrag(null);
    },
  });

  return { rowRef, handleProps, dragFrom: drag?.from ?? null, dragOver: drag?.over ?? null, announce };
}

type ReorderHandleProps = ReturnType<ReturnType<typeof useReorder>["handleProps"]>;

/** The six-dot grip: a 44px target at the leading edge of a row. */
export function ReorderHandle({ grabbing, ...rest }: ReorderHandleProps) {
  return (
    <button
      type="button"
      {...rest}
      className={
        "grid place-items-center flex-none size-tap-min rounded-sm touch-none " +
        (grabbing
          ? "cursor-grabbing bg-primary-soft text-on-primary-soft"
          : "cursor-grab text-ink-muted hover:bg-surface-muted hover:text-ink")
      }
    >
      <Icon name="grip" size={20} />
    </button>
  );
}
