import type { ReactNode } from "react";
import { chart } from "@/lib/chart-theme";

export interface RankedRow {
  key: string;
  label: string;
  /** Full text for the native tooltip, e.g. the whole URL. */
  title?: string;
  value: number;
  /** The one number printed at the bar end. */
  display: ReactNode;
  /** Secondary text under the label. */
  detail?: ReactNode;
  /** Draw this bar in the accent colour (emphasis); the rest stay neutral. */
  emphasis?: boolean;
}

/** Horizontal ranked bars on one baseline. Rows arrive sorted; bars scale to the first (largest) row. */
export function RankedBars({
  rows,
  accentAll = false,
  max: sharedMax,
}: {
  rows: RankedRow[];
  accentAll?: boolean;
  /** Pass when several lists must share one scale. */
  max?: number;
}) {
  const max = sharedMax ?? (rows.reduce((m, r) => Math.max(m, r.value), 0) || 1);
  return (
    <ol className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="text-[13px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-neutral-200" title={r.title ?? r.label}>
              {r.label}
            </span>
            <span className="num shrink-0 text-neutral-300">{r.display}</span>
          </div>
          {r.detail && <div className="truncate text-xs text-muted-foreground">{r.detail}</div>}
          <span className="mt-1.5 block h-1.5 rounded-full" style={{ backgroundColor: chart.track }}>
            <span
              className="block h-full rounded-full"
              style={{
                width: `${Math.max(1, (r.value / max) * 100)}%`,
                backgroundColor: accentAll || r.emphasis ? chart.accent : chart.contextLight,
              }}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}
