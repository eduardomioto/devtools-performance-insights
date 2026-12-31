"use client";

import { useCallback, useState, type ReactNode } from "react";

export interface TipState {
  x: number;
  y: number;
  content: ReactNode;
}

/** One floating tooltip per chart. Marks call `show` on pointer move / focus and `hide` on leave / blur. */
export function useHoverTip() {
  const [tip, setTip] = useState<TipState | null>(null);

  const show = useCallback((event: { clientX: number; clientY: number } | DOMRect, content: ReactNode) => {
    if ("clientX" in event) setTip({ x: event.clientX, y: event.clientY, content });
    else setTip({ x: event.left + event.width / 2, y: event.top, content });
  }, []);
  const hide = useCallback(() => setTip(null), []);

  const node = tip ? (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 max-w-xs -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-lg border bg-[#141416] px-3 py-2 text-xs shadow-xl"
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.content}
    </div>
  ) : null;

  return { show, hide, node };
}

/** Tooltip body: the value leads, the label follows. */
export function TipRows({
  title,
  rows,
}: {
  title?: ReactNode;
  rows: { label: ReactNode; value: ReactNode; color?: string }[];
}) {
  return (
    <div className="space-y-1.5">
      {title && <div className="max-w-[16rem] truncate text-muted-foreground">{title}</div>}
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          {r.color && <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ backgroundColor: r.color }} />}
          <span className="num font-medium text-foreground">{r.value}</span>
          <span className="text-muted-foreground">{r.label}</span>
        </div>
      ))}
    </div>
  );
}
