"use client";

import { AlertTriangle } from "lucide-react";
import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { TipRows, useHoverTip } from "@/components/charts/hover-tip";
import { chart } from "@/lib/chart-theme";
import { formatBytes, formatMs, formatMsTick, niceTicks, tickAlignClass } from "@/lib/format";
import type { WasmModule } from "@/types/profiling-type";

/** The score takes 5 points for every module that compiles for more than 100 ms. */
const SLOW_COMPILE_MS = 100;

const STAGES = [
  { key: "loadTime", label: "Download", color: chart.ordinal3[0] },
  { key: "compileTime", label: "Compile", color: chart.ordinal3[1] },
  { key: "instantiateTime", label: "Instantiate", color: chart.ordinal3[2] },
] as const;

/** Stacked bars per module: the three stages are ordered, so they share one hue from dark to bright. */
export function WasmPerformanceChart({ modules }: { modules: WasmModule[] }) {
  const { show, hide, node } = useHoverTip();

  if (modules.length === 0) {
    return (
      <ChartCard title="WebAssembly modules" description="No WebAssembly modules in this profile.">
        <div className="py-6" />
      </ChartCard>
    );
  }

  const rows = modules
    .map((m) => ({ ...m, total: m.loadTime + m.compileTime + m.instantiateTime }))
    .sort((a, b) => b.total - a.total);
  const ticks = niceTicks(rows[0].total || 1, 4);
  const axisMax = ticks[ticks.length - 1] || 1;
  const pct = (ms: number) => `${(ms / axisMax) * 100}%`;
  const slow = rows.filter((m) => m.compileTime > SLOW_COMPILE_MS).length;

  return (
    <ChartCard
      title="WebAssembly modules"
      description="Time to download, compile and instantiate each module, longest first."
      meta={
        slow > 0 ? (
          <span>
            <span className="num text-foreground">{slow}</span> compile slower than {SLOW_COMPILE_MS} ms
          </span>
        ) : undefined
      }
      legend={STAGES.map((s) => (
        <LegendItem key={s.key} color={s.color} label={s.label} />
      ))}
      table={
        <DataTable
          caption="WebAssembly modules"
          columns={[
            { label: "Module" },
            { label: "Size", align: "right" },
            { label: "Download", align: "right" },
            { label: "Compile", align: "right" },
            { label: "Instantiate", align: "right" },
            { label: "Total", align: "right" },
          ]}
          rows={rows.map((m) => [
            m.name,
            formatBytes(m.size),
            formatMs(m.loadTime),
            formatMs(m.compileTime),
            formatMs(m.instantiateTime),
            formatMs(m.total),
          ])}
        />
      }
    >
      <div className="space-y-2">
        {rows.map((m) => (
          <div
            key={m.name}
            className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3 text-[13px] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-neutral-200" title={m.name}>
                {m.name.replace(/\.wasm$/, "")}
              </span>
              {m.compileTime > SLOW_COMPILE_MS && (
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0 text-[#f5c451]"
                  strokeWidth={1.5}
                  aria-label={`Compile over ${SLOW_COMPILE_MS} ms`}
                />
              )}
            </span>
            <div className="relative mr-16 h-3.5 min-w-0">
              <div className="absolute inset-y-0 left-0 flex gap-[2px]" style={{ width: pct(m.total) }}>
                {STAGES.map((s, i) => {
                  const v = m[s.key];
                  if (v <= 0) return null;
                  return (
                    <span
                      key={s.key}
                      className={`h-full ${i === STAGES.length - 1 ? "rounded-r-[4px]" : ""}`}
                      style={{ flexGrow: v, flexBasis: 0, backgroundColor: s.color, minWidth: 2 }}
                      onPointerMove={(e) =>
                        show(
                          e,
                          <TipRows
                            title={m.name}
                            rows={STAGES.map((st) => ({
                              label: st.label.toLowerCase(),
                              value: formatMs(m[st.key]),
                              color: st.color,
                            }))}
                          />
                        )
                      }
                      onPointerLeave={hide}
                    />
                  );
                })}
              </div>
              <span
                className="num absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-2 text-xs text-neutral-300"
                style={{ left: pct(m.total) }}
              >
                {formatMs(m.total)}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
        <div />
        <div className="relative mr-16 h-5 border-t" style={{ borderColor: chart.axis }}>
          <div className="relative h-full">
            {ticks.map((t) => (
              <span
                key={t}
                className={`num absolute top-1.5 whitespace-nowrap text-[11px] text-muted-foreground ${tickAlignClass(t / axisMax)}`}
                style={{ left: pct(t) }}
              >
                {formatMsTick(t)}
              </span>
            ))}
          </div>
        </div>
      </div>
      {node}
    </ChartCard>
  );
}
