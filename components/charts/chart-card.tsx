"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  /** One sentence: what is plotted and in which unit. */
  description?: ReactNode;
  /** Headline figure shown at the top right (e.g. "41.2 s recorded"). */
  meta?: ReactNode;
  /** Legend, placed under the header, left aligned. */
  legend?: ReactNode;
  /** Table twin of the chart. When given, a Chart / Table switch is shown. */
  table?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Card frame shared by every chart: title, unit line, optional legend and a table view. */
export function ChartCard({ title, description, meta, legend, table, className, children }: ChartCardProps) {
  const [view, setView] = useState<"chart" | "table">("chart");

  return (
    <section className={cn("min-w-0 rounded-xl border bg-card", className)} aria-label={title}>
      <header className="flex items-start justify-between gap-6 px-5 pt-5">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-medium text-foreground">{title}</h3>
          {description && <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
          {meta && <div className="text-right text-[13px] text-muted-foreground">{meta}</div>}
          {table && (
            <div role="group" aria-label="View" className="flex rounded-md border p-0.5 text-xs">
              {(["chart", "table"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={cn(
                    "rounded px-2.5 py-1 capitalize transition-colors",
                    view === v ? "bg-white/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      {legend && view === "chart" && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pt-4 text-xs text-muted-foreground">
          {legend}
        </div>
      )}
      <div className="px-5 pb-5 pt-4">
        {view === "chart" ? children : <div className="overflow-x-auto">{table}</div>}
      </div>
    </section>
  );
}

/** Legend entry: a swatch that mirrors the mark (rect for bars and cells, line for lines). */
export function LegendItem({
  color,
  label,
  shape = "rect",
}: {
  color: string;
  label: ReactNode;
  shape?: "rect" | "line" | "dot";
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className={cn(
          shape === "rect" && "h-2.5 w-2.5 rounded-[3px]",
          shape === "line" && "h-0.5 w-3.5 rounded-full",
          shape === "dot" && "h-2.5 w-2.5 rounded-full"
        )}
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

/** Plain data table used for every chart's table view. */
export function DataTable({
  columns,
  rows,
  caption,
}: {
  columns: { label: string; align?: "left" | "right" }[];
  rows: ReactNode[][];
  caption?: string;
}) {
  return (
    <table className="w-full text-left text-[13px]">
      {caption && <caption className="sr-only">{caption}</caption>}
      <thead>
        <tr className="border-b text-xs text-muted-foreground">
          {columns.map((c, i) => (
            <th
              key={`${i}-${c.label}`}
              scope="col"
              className={cn("py-2 pr-4 font-normal", c.align === "right" && "text-right")}
            >
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-border/60 last:border-0">
            {row.map((cell, j) => (
              <td
                key={j}
                className={cn(
                  "py-2 pr-4 text-neutral-300",
                  columns[j]?.align === "right" && "num text-right",
                  j === 0 && "text-foreground"
                )}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
