"use client";

import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { TipRows, useHoverTip } from "@/components/charts/hover-tip";
import { chart } from "@/lib/chart-theme";
import { formatBytes, formatCount, formatMs, formatPercent } from "@/lib/format";
import type { ProtocolInfo } from "@/types/profiling-type";

const ORDER = ["http/1.1", "http/1.0", "h2", "http/2", "h3", "http/3"];
const LABEL: Record<string, string> = {
  "http/1.0": "HTTP/1.0",
  "http/1.1": "HTTP/1.1",
  h2: "HTTP/2",
  "http/2": "HTTP/2",
  h3: "HTTP/3",
  "http/3": "HTTP/3",
};

/** Protocol versions are ordered (1.1 -> 2 -> 3), so they share one hue from dark to bright. */
function protocolColor(index: number, count: number) {
  if (count <= 1) return chart.accent;
  const ramp = chart.ordinal3;
  return ramp[Math.round((index / (count - 1)) * (ramp.length - 1))];
}

export function ProtocolPerformanceChart({ protocols }: { protocols: ProtocolInfo[] }) {
  const { show, hide, node } = useHoverTip();

  if (protocols.length === 0) {
    return (
      <ChartCard title="Protocols" description="No protocol information in this profile.">
        <div className="py-6" />
      </ChartCard>
    );
  }

  const rank = (p: string) => {
    const i = ORDER.indexOf(p.toLowerCase());
    return i === -1 ? -1 : i;
  };
  const rows = [...protocols].sort((a, b) => rank(a.protocol) - rank(b.protocol));
  const total = rows.reduce((s, p) => s + p.requests, 0) || 1;
  const maxLatency = Math.max(...rows.map((p) => p.avgLatency), 1);
  const slowest = rows.reduce((a, b) => (b.avgLatency > a.avgLatency ? b : a));
  const name = (p: string) => LABEL[p.toLowerCase()] ?? p.toUpperCase();
  const colored = rows.map((p, i) => ({ ...p, color: protocolColor(i, rows.length), label: name(p.protocol) }));

  return (
    <ChartCard
      title="Protocols"
      description="Share of requests per HTTP version, and how long each took on average."
      legend={colored.map((p) => (
        <LegendItem key={p.protocol} color={p.color} label={p.label} />
      ))}
      table={
        <DataTable
          caption="Requests by protocol"
          columns={[
            { label: "Protocol" },
            { label: "Requests", align: "right" },
            { label: "Share", align: "right" },
            { label: "Transferred", align: "right" },
            { label: "Avg latency", align: "right" },
            { label: "Domains", align: "right" },
          ]}
          rows={colored.map((p) => [
            p.label,
            formatCount(p.requests),
            formatPercent(p.requests / total),
            formatBytes(p.totalSize),
            formatMs(p.avgLatency),
            p.domains.length,
          ])}
        />
      }
    >
      {/* one whole split by protocol */}
      <div
        className="flex h-2 gap-[2px]"
        role="img"
        aria-label={colored.map((p) => `${p.label} ${formatPercent(p.requests / total)}`).join(", ")}
      >
        {colored.map((p) =>
          p.requests > 0 ? (
            <span
              key={p.protocol}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(p.requests / total) * 100}%`, backgroundColor: p.color }}
              onPointerMove={(e) =>
                show(
                  e,
                  <TipRows
                    title={p.label}
                    rows={[{ label: "of requests", value: formatPercent(p.requests / total, 1) }]}
                  />
                )
              }
              onPointerLeave={hide}
            />
          ) : null
        )}
      </div>

      <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 text-[13px]">
        <span className="text-xs text-muted-foreground">Protocol</span>
        <span className="text-xs text-muted-foreground">Average latency</span>
        <span className="text-right text-xs text-muted-foreground">Requests · transferred</span>
        {colored.map((p) => (
          <div key={p.protocol} className="contents">
            <span className="flex items-center gap-2 text-neutral-200">
              <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: p.color }} />
              {p.label}
            </span>
            <span className="flex min-w-0 items-center gap-3">
              <span className="h-2 min-w-0 flex-1 rounded-full" style={{ backgroundColor: chart.track }}>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${(p.avgLatency / maxLatency) * 100}%`,
                    backgroundColor: p === slowest && rows.length > 1 ? chart.accent : chart.contextLight,
                  }}
                />
              </span>
              <span className="num w-16 shrink-0 text-right text-neutral-200">{formatMs(p.avgLatency)}</span>
            </span>
            <span className="num text-right text-muted-foreground">
              {formatCount(p.requests)} · {formatBytes(p.totalSize)}
            </span>
          </div>
        ))}
      </div>
      {rows.length > 1 && (
        <p className="mt-4 text-[13px] text-muted-foreground">
          {name(slowest.protocol)} is the slowest at{" "}
          <span className="num text-neutral-200">{formatMs(slowest.avgLatency)}</span> per request on average.
        </p>
      )}
      {node}
    </ChartCard>
  );
}
