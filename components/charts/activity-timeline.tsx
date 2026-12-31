"use client";

import { useCallback, useRef, useState } from "react";
import { ChartCard, DataTable } from "@/components/charts/chart-card";
import { TipRows, useHoverTip } from "@/components/charts/hover-tip";
import { amberHeat, chart } from "@/lib/chart-theme";
import { formatCount, formatMs, formatMsTick, formatPercent, niceTicks, tickAlignClass } from "@/lib/format";
import type { Lane, Milestone } from "@/lib/timeline";

interface ActivityTimelineProps {
  lanes: Lane[];
  bucketMs: number;
  durationMs: number;
  milestones: Milestone[];
}

/** Heat-strip timeline: one lane per kind of work, brightness = how busy that slice of time was. */
export function ActivityTimeline({ lanes, bucketMs, durationMs, milestones }: ActivityTimelineProps) {
  const { show, hide, node } = useHoverTip();
  const [hoverBucket, setHoverBucket] = useState<number | null>(null);
  const [plotRef, plotW] = useElementWidth(720);
  const buckets = lanes[0]?.values.length ?? 0;
  const hasActivity = lanes.some((l) => l.total > 0);

  if (!hasActivity || buckets === 0) {
    return (
      <ChartCard title="Activity over time" description="No timed events were found in this profile.">
        <p className="py-10 text-center text-sm text-muted-foreground">
          Record with the Performance panel (not Lighthouse) so the profile contains trace events.
        </p>
      </ChartCard>
    );
  }

  const ticks = niceTicks(durationMs, plotW < 360 ? 4 : 8).filter((t) => t <= durationMs * 1.001);
  const pct = (ms: number) => `${Math.min(100, (ms / durationMs) * 100)}%`;
  const placed = placeMilestoneLabels(milestones, durationMs, plotW);

  const onMove = (lane: Lane, e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const b = Math.min(buckets - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * buckets)));
    setHoverBucket(b);
    const v = lane.values[b];
    const from = b * bucketMs;
    show(
      e,
      <TipRows
        title={`${lane.label} · ${formatMs(from)} – ${formatMs(from + bucketMs)}`}
        rows={[laneValueRow(lane, v)]}
      />
    );
  };

  const table = (
    <div className="space-y-6">
      <DataTable
        caption="Activity by lane"
        columns={[
          { label: "Lane" },
          { label: "Total", align: "right" },
          { label: "Share of recording", align: "right" },
          { label: "Busiest slice", align: "right" },
        ]}
        rows={lanes.map((l) =>
          l.unit === "busy"
            ? [l.label, formatMs(l.total), formatPercent(l.total / durationMs, 1), formatPercent(l.peak)]
            : [l.label, `${formatCount(l.total)} requests`, "–", `${l.peak.toFixed(1)} in flight`]
        )}
      />
      {milestones.length > 0 && (
        <DataTable
          caption="Page milestones"
          columns={[{ label: "Milestone" }, { label: "Time", align: "right" }]}
          rows={milestones.map((m) => [`${m.label} (${m.key})`, formatMs(m.ms)])}
        />
      )}
    </div>
  );

  return (
    <ChartCard
      title="Activity over time"
      description="How busy each part of the browser was during the recording. Brighter means busier."
      meta={
        <span>
          <span className="num text-foreground">{formatMs(durationMs)}</span> recorded
        </span>
      }
      legend={
        <>
          <span className="inline-flex items-center gap-2">
            <span>Idle</span>
            <span
              aria-hidden
              className="h-2.5 w-24 rounded-[3px]"
              style={{ background: `linear-gradient(to right, ${amberHeat(0.01)}, ${amberHeat(1)})` }}
            />
            <span>Fully busy</span>
          </span>
          {milestones.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
              <span aria-hidden className="h-3 w-px bg-neutral-300" />
              {milestones.map((m) => (
                <span key={m.key} title={m.label}>
                  {m.key} <span className="num text-neutral-300">{formatMs(m.ms)}</span>
                </span>
              ))}
            </span>
          )}
          <span>Network: requests in flight, relative to its peak</span>
        </>
      }
      table={table}
    >
      <div className="flex gap-3 sm:gap-4">
        {/* lane labels */}
        <div className="w-[5.5rem] shrink-0 sm:w-48">
          <div className="h-11" />
          {lanes.map((lane) => (
            <div key={lane.key} className="flex h-7 items-center justify-between gap-2 text-[13px]">
              <span className={`truncate ${lane.total === 0 ? "text-neutral-600" : "text-neutral-200"}`}>
                <span className="sm:hidden">{lane.shortLabel}</span>
                <span className="hidden sm:inline">{lane.label}</span>
              </span>
              <span className="num hidden text-xs text-muted-foreground sm:inline">
                {lane.total === 0 ? "none" : lane.unit === "busy" ? formatMs(lane.total) : formatCount(lane.total)}
              </span>
            </div>
          ))}
        </div>

        {/* strips, milestones and axis share one coordinate system */}
        <div ref={plotRef} className="relative min-w-0 flex-1">
          <div className="relative h-11">
            {placed.map((g) => (
              <span
                key={g.keys}
                className={`num absolute whitespace-nowrap text-[11px] text-neutral-300 ${tickAlignClass(g.ms / durationMs)}`}
                style={{ left: pct(g.ms), top: g.row === 0 ? 2 : 22 }}
                title={g.title}
              >
                {g.keys}
              </span>
            ))}
          </div>

          <div className="relative">
            {lanes.map((lane) => {
              const empty = lane.total === 0;
              const norm = lane.unit === "busy" ? 1 : lane.peak || 1;
              return (
                <div
                  key={lane.key}
                  className={`relative my-[2px] h-6 overflow-hidden rounded-[4px] ${empty ? "" : "cursor-crosshair"}`}
                  style={{ backgroundColor: chart.track }}
                  onPointerMove={(e) => !empty && onMove(lane, e)}
                  onPointerLeave={() => {
                    hide();
                    setHoverBucket(null);
                  }}
                >
                  {!empty && (
                    <svg
                      className="absolute inset-0 h-full w-full"
                      viewBox={`0 0 ${buckets} 1`}
                      preserveAspectRatio="none"
                      aria-hidden
                    >
                      {lane.values.map((v, i) =>
                        v > 0 ? <rect key={i} x={i} y={0} width={1.04} height={1} fill={amberHeat(v / norm)} /> : null
                      )}
                    </svg>
                  )}
                </div>
              );
            })}

            {/* milestone rules and the hover crosshair */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {milestones.map((m) => (
                <span
                  key={m.key}
                  className="absolute -top-3 bottom-0 w-px bg-neutral-300/70"
                  style={{ left: pct(m.ms) }}
                />
              ))}
              {hoverBucket !== null && (
                <span
                  className="absolute inset-y-0 w-px bg-white"
                  style={{ left: pct((hoverBucket + 0.5) * bucketMs) }}
                />
              )}
            </div>
          </div>

          <div className="relative mt-2 h-5 border-t" style={{ borderColor: chart.axis }}>
            {ticks.map((t) => (
              <span
                key={t}
                className={`num absolute top-1.5 whitespace-nowrap text-[11px] text-muted-foreground ${tickAlignClass(t / durationMs)}`}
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

function laneValueRow(lane: Lane, v: number) {
  if (lane.unit === "busy") return { label: "busy", value: formatPercent(v) };
  return { label: "requests in flight (average)", value: v.toFixed(1) };
}

/** Width of an element in px, kept current with a ResizeObserver. */
function useElementWidth(initial: number) {
  const [width, setWidth] = useState(initial);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(el);
  }, []);
  return [ref, width] as const;
}

const LABEL_CHAR_PX = 7;
const LABEL_GAP_PX = 8;

/**
 * Milestone keys above the rules. Each label takes the first of two rows where it fits;
 * when neither row has room it joins the previous label ("FCP · DCL"), so keys never overlap.
 */
function placeMilestoneLabels(milestones: Milestone[], durationMs: number, plotW: number) {
  type Group = { keys: string; title: string; ms: number; row: number; start: number; end: number };
  const groups: Group[] = [];
  const rowEnd = [-Infinity, -Infinity];
  const span = (text: string, x: number) => {
    const w = text.length * LABEL_CHAR_PX;
    const f = x / plotW;
    const start = f >= 0.97 ? x - w : f === 0 ? x : x - w / 2;
    return [start, start + w] as const;
  };
  for (const m of milestones) {
    const x = Math.min(1, m.ms / durationMs) * plotW;
    const [start, end] = span(m.key, x);
    const row = rowEnd.findIndex((e) => e + LABEL_GAP_PX <= start);
    const tip = `${m.label}: ${formatMs(m.ms)}`;
    if (row >= 0) {
      groups.push({ keys: m.key, title: tip, ms: m.ms, row, start, end });
      rowEnd[row] = end;
      continue;
    }
    const last = groups[groups.length - 1];
    last.keys = `${last.keys} · ${m.key}`;
    last.title = `${last.title}\n${tip}`;
    const [, e] = span(last.keys, Math.min(1, last.ms / durationMs) * plotW);
    last.end = e;
    rowEnd[last.row] = e;
  }
  return groups;
}
