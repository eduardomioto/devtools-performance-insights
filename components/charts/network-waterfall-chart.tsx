"use client";

import { useMemo, useState } from "react";
import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { TipRows, useHoverTip } from "@/components/charts/hover-tip";
import { chart } from "@/lib/chart-theme";
import {
  fileNameFromUrl,
  formatBytes,
  formatCount,
  formatMs,
  formatMsTick,
  niceTicks,
  tickAlignClass,
} from "@/lib/format";
import type { Milestone } from "@/lib/timeline";
import type { NetworkRequest } from "@/types/profiling-type";

/** Same threshold the score uses: every request over 1 s takes 1 point off (at most 10). */
const SLOW_MS = 1000;
const PAGE = 60;

type SortKey = "start" | "duration" | "size";

interface NetworkWaterfallChartProps {
  requests: NetworkRequest[];
  milestones: Milestone[];
}

export function NetworkWaterfallChart({ requests, milestones }: NetworkWaterfallChartProps) {
  const hasStart = requests.some((r) => typeof r.startTime === "number");
  const [sort, setSort] = useState<SortKey>(hasStart ? "start" : "duration");
  const [type, setType] = useState("all");
  const [slowOnly, setSlowOnly] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { show, hide, node } = useHoverTip();

  const types = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of requests) counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [requests]);

  const rows = useMemo(() => {
    const list = requests.filter((r) => (type === "all" || r.type === type) && (!slowOnly || r.duration > SLOW_MS));
    const by: Record<SortKey, (a: NetworkRequest, b: NetworkRequest) => number> = {
      start: (a, b) => (a.startTime ?? 0) - (b.startTime ?? 0) || b.duration - a.duration,
      duration: (a, b) => b.duration - a.duration,
      size: (a, b) => b.size - a.size,
    };
    return list.sort(by[sort]);
  }, [requests, type, slowOnly, sort]);

  if (requests.length === 0) {
    return (
      <ChartCard title="Network waterfall" description="No network requests were found in this profile.">
        <div className="py-10" />
      </ChartCard>
    );
  }

  const endMs = requests.reduce((m, r) => Math.max(m, (hasStart ? (r.startTime ?? 0) : 0) + r.duration), 1);
  const ticks = niceTicks(endMs, 6).filter((t) => t <= endMs * 1.001);
  const pct = (ms: number) => `${Math.min(100, (ms / endMs) * 100)}%`;
  const slowCount = requests.filter((r) => r.duration > SLOW_MS).length;
  const visible = expanded ? rows : rows.slice(0, PAGE);

  const table = (
    <DataTable
      caption="Network requests"
      columns={[
        { label: "Request" },
        { label: "Type" },
        { label: "Protocol" },
        { label: "Status", align: "right" },
        { label: "Start", align: "right" },
        { label: "Duration", align: "right" },
        { label: "Size", align: "right" },
      ]}
      rows={rows.map((r) => [
        <span key="u" className="block max-w-[28rem] truncate" title={r.url}>
          {r.url}
        </span>,
        r.type,
        r.protocol,
        r.status,
        hasStart ? formatMs(r.startTime ?? 0) : "–",
        formatMs(r.duration),
        formatBytes(r.size),
      ])}
    />
  );

  return (
    <ChartCard
      title="Network waterfall"
      description={
        hasStart
          ? "When each request started and how long it took. Hover a row for its full URL."
          : "This profile has no request start times, so bars show duration only."
      }
      meta={
        <span>
          <span className="num text-foreground">{formatCount(slowCount)}</span> of{" "}
          <span className="num text-foreground">{formatCount(requests.length)}</span> slower than 1 s
        </span>
      }
      legend={
        <>
          <LegendItem color={chart.context} label="Request" />
          <LegendItem color={chart.accent} label="Slower than 1 s (lowers the score)" />
          {milestones.length > 0 && hasStart && (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden className="h-3 w-px bg-neutral-300" />
              Page milestones
            </span>
          )}
        </>
      }
      table={table}
    >
      {/* controls: they only change what this list shows */}
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px]">
        <label className="flex items-center gap-2 text-muted-foreground">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-md border bg-background px-2 py-1 text-foreground"
          >
            {hasStart && <option value="start">Start time</option>}
            <option value="duration">Slowest first</option>
            <option value="size">Largest first</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-muted-foreground">
          Type
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-md border bg-background px-2 py-1 text-foreground"
          >
            <option value="all">All ({formatCount(requests.length)})</option>
            {types.map(([t, n]) => (
              <option key={t} value={t}>
                {t} ({formatCount(n)})
              </option>
            ))}
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
          <input
            type="checkbox"
            checked={slowOnly}
            onChange={(e) => setSlowOnly(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#f5a524]"
          />
          Only slower than 1 s
        </label>
        <span className="num ml-auto text-xs text-muted-foreground">{formatCount(rows.length)} shown</span>
      </div>

      {/* axis */}
      <div className="flex gap-3 text-[11px] text-muted-foreground">
        <div className="w-28 shrink-0 sm:w-56" />
        <div className="relative h-5 min-w-0 flex-1">
          {ticks.map((t, i) => (
            <span
              key={t}
              className={`num absolute whitespace-nowrap ${i % 2 ? "hidden sm:inline" : ""} ${tickAlignClass(t / endMs)}`}
              style={{ left: pct(t) }}
            >
              {formatMsTick(t)}
            </span>
          ))}
        </div>
        <div className="hidden w-36 shrink-0 sm:block" />
      </div>

      <div className="relative max-h-[560px] overflow-y-auto border-t" style={{ borderColor: chart.grid }}>
        {visible.map((r, i) => {
          const start = hasStart ? (r.startTime ?? 0) : 0;
          const slow = r.duration > SLOW_MS;
          const failed = r.status >= 400;
          return (
            <div
              key={`${r.url}-${i}`}
              className="group flex h-7 items-center gap-3 text-[13px] hover:bg-white/[0.03]"
              onPointerMove={(e) =>
                show(
                  e,
                  <TipRows
                    title={r.url}
                    rows={[
                      { label: "duration", value: formatMs(r.duration) },
                      ...(hasStart ? [{ label: "start", value: formatMs(start) }] : []),
                      { label: "transferred", value: formatBytes(r.size) },
                      { label: `${r.type} · ${r.protocol}`, value: r.status },
                    ]}
                  />
                )
              }
              onPointerLeave={hide}
            >
              <div className="flex w-28 shrink-0 items-center gap-2 sm:w-56">
                <span className="truncate text-neutral-300" title={r.url}>
                  {fileNameFromUrl(r.url)}
                </span>
                {failed && (
                  <span className="num shrink-0 rounded border border-destructive/40 px-1 text-[11px] text-destructive">
                    {r.status}
                  </span>
                )}
              </div>
              <div className="relative h-full min-w-0 flex-1">
                {ticks.map((t) => (
                  <span
                    key={t}
                    aria-hidden
                    className="absolute inset-y-0 w-px"
                    style={{ left: pct(t), backgroundColor: chart.grid }}
                  />
                ))}
                {hasStart &&
                  milestones.map((m) => (
                    <span
                      key={m.key}
                      aria-hidden
                      className="absolute inset-y-0 w-px bg-neutral-300/40"
                      style={{ left: pct(m.ms) }}
                    />
                  ))}
                <span
                  className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-[3px]"
                  style={{
                    left: pct(start),
                    width: `max(2px, ${(r.duration / endMs) * 100}%)`,
                    backgroundColor: slow ? chart.accent : chart.context,
                  }}
                />
              </div>
              <span className="num hidden w-16 shrink-0 text-right text-neutral-300 sm:block">
                {formatMs(r.duration)}
              </span>
              <span className="num hidden w-16 shrink-0 text-right text-muted-foreground sm:block">
                {formatBytes(r.size)}
              </span>
            </div>
          );
        })}
        {rows.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No requests match.</p>}
      </div>

      {rows.length > PAGE && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-[13px] text-neutral-300 transition-colors hover:text-foreground"
        >
          {expanded ? `Show the first ${PAGE}` : `Show all ${formatCount(rows.length)} requests`}
        </button>
      )}
      {node}
    </ChartCard>
  );
}
