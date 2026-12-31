"use client";

import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { TipRows, useHoverTip } from "@/components/charts/hover-tip";
import { chart } from "@/lib/chart-theme";
import { formatBytes, formatCount, formatMs, formatMsTick, niceTicks, tickAlignClass } from "@/lib/format";
import type { ComplexPerformanceData, NetworkRequest } from "@/types/profiling-type";

const ORDER = ["http/1.0", "http/1.1", "h2", "http/2", "h3", "http/3"];
const LABEL: Record<string, string> = {
  "http/1.0": "HTTP/1.0",
  "http/1.1": "HTTP/1.1",
  h2: "HTTP/2",
  "http/2": "HTTP/2",
  h3: "HTTP/3",
  "http/3": "HTTP/3",
};
const label = (p: string) => LABEL[p.toLowerCase()] ?? p.toUpperCase();
const rank = (p: string) => ORDER.indexOf(p.toLowerCase());

function quantile(sorted: number[], q: number) {
  if (sorted.length === 0) return 0;
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

export default function ProtocolAnalysis({ data }: { data: ComplexPerformanceData }) {
  const { show, hide, node } = useHoverTip();
  const requests = data.networkRequests;

  // protocols present, in version order, each with one step of the ordinal ramp
  const protocols = [...new Set(requests.map((r) => r.protocol))].sort((a, b) => rank(a) - rank(b));
  const color = (p: string) => {
    const i = protocols.indexOf(p);
    if (protocols.length <= 1) return chart.accent;
    return chart.ordinal3[Math.round((i / (protocols.length - 1)) * (chart.ordinal3.length - 1))];
  };

  // request duration spread per protocol
  const spread = protocols.map((p) => {
    const d = requests
      .filter((r) => r.protocol === p)
      .map((r) => r.duration)
      .sort((a, b) => a - b);
    return { protocol: p, count: d.length, p50: quantile(d, 0.5), p90: quantile(d, 0.9) };
  });
  const spreadTicks = niceTicks(Math.max(...spread.map((s) => s.p90), 1), 5);
  const spreadMax = spreadTicks[spreadTicks.length - 1] || 1;
  const sx = (ms: number) => `${(ms / spreadMax) * 100}%`;

  // real requests per domain and protocol
  const byDomain = new Map<string, Record<string, number>>();
  for (const r of requests) {
    const row = byDomain.get(r.domain) ?? {};
    row[r.protocol] = (row[r.protocol] ?? 0) + 1;
    byDomain.set(r.domain, row);
  }
  const domainRows = [...byDomain.entries()]
    .map(([domain, counts]) => ({ domain, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total);
  const domainMax = domainRows[0]?.total || 1;

  // priority x protocol
  const priorities = [...new Set(requests.map((r) => r.priority))];
  const count = (pred: (r: NetworkRequest) => boolean) => requests.filter(pred).length;

  const legend = protocols.map((p) => <LegendItem key={p} color={color(p)} label={label(p)} />);
  const h1 = requests.filter((r) => /^http\/1/i.test(r.protocol));
  const h1Domains = new Set(h1.map((r) => r.domain));
  const slowDomains = data.domains.filter((d) => d.avgResponseTime > 1000);

  if (requests.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No network requests in this profile.</p>;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ChartCard
          title="Request duration by protocol"
          description="Median and 90th percentile. The line runs from the typical request to the slow tail."
          legend={
            <>
              <LegendItem shape="dot" color={chart.contextLight} label="Median" />
              <LegendItem shape="dot" color={chart.accent} label="90th percentile" />
            </>
          }
          table={
            <DataTable
              caption="Request duration by protocol"
              columns={[
                { label: "Protocol" },
                { label: "Requests", align: "right" },
                { label: "Median", align: "right" },
                { label: "90th percentile", align: "right" },
              ]}
              rows={spread.map((s) => [label(s.protocol), formatCount(s.count), formatMs(s.p50), formatMs(s.p90)])}
            />
          }
        >
          <div className="space-y-4">
            {spread.map((s) => (
              <div key={s.protocol} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 text-[13px]">
                <div>
                  <div className="text-neutral-200">{label(s.protocol)}</div>
                  <div className="num text-xs text-muted-foreground">{formatCount(s.count)} requests</div>
                </div>
                <div
                  className="relative h-8"
                  onPointerMove={(e) =>
                    show(
                      e,
                      <TipRows
                        title={label(s.protocol)}
                        rows={[
                          { label: "median", value: formatMs(s.p50) },
                          { label: "90th percentile", value: formatMs(s.p90) },
                        ]}
                      />
                    )
                  }
                  onPointerLeave={hide}
                >
                  <span className="absolute inset-x-0 top-1/2 h-px" style={{ backgroundColor: chart.grid }} />
                  <span
                    className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full"
                    style={{
                      left: sx(s.p50),
                      width: `calc(${sx(s.p90)} - ${sx(s.p50)})`,
                      backgroundColor: chart.contextLight,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2"
                    style={{
                      left: sx(s.p50),
                      backgroundColor: chart.contextLight,
                      ["--tw-ring-color" as string]: chart.surface,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2"
                    style={{
                      left: sx(s.p90),
                      backgroundColor: chart.accent,
                      ["--tw-ring-color" as string]: chart.surface,
                    }}
                  />
                  <span
                    className={`num absolute -top-2.5 whitespace-nowrap text-[11px] text-neutral-300 ${tickAlignClass(s.p90 / spreadMax)}`}
                    style={{ left: sx(s.p90) }}
                  >
                    {formatMs(s.p90)}
                  </span>
                </div>
              </div>
            ))}
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4">
              <div />
              <div className="relative h-5 border-t" style={{ borderColor: chart.axis }}>
                {spreadTicks.map((t) => (
                  <span
                    key={t}
                    className={`num absolute top-1.5 whitespace-nowrap text-[11px] text-muted-foreground ${tickAlignClass(t / spreadMax)}`}
                    style={{ left: sx(t) }}
                  >
                    {formatMsTick(t)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Findings" description="What the protocol mix means for this page.">
          <ul className="space-y-4 text-[13px]">
            {h1.length > 0 ? (
              <Finding warn title={`${formatCount(h1.length)} requests still use HTTP/1.1`}>
                From {h1Domains.size} {h1Domains.size === 1 ? "domain" : "domains"}:{" "}
                {[...h1Domains].slice(0, 3).join(", ")}
                {h1Domains.size > 3 ? "…" : ""}. Chrome opens at most 6 connections per host on HTTP/1.1, so these queue
                behind each other. Enabling HTTP/2 or HTTP/3 on those servers lets them share one connection.
              </Finding>
            ) : (
              <Finding title="No HTTP/1.1 requests">Every request uses HTTP/2 or newer.</Finding>
            )}
            {slowDomains.length > 0 && (
              <Finding
                warn
                title={`${slowDomains.length} ${slowDomains.length === 1 ? "domain answers" : "domains answer"} slower than 1 s on average`}
              >
                {slowDomains
                  .slice(0, 3)
                  .map((d) => `${d.domain} (${formatMs(d.avgResponseTime)})`)
                  .join(", ")}
                . Check server response time and caching for these hosts.
              </Finding>
            )}
            <Finding
              title={`${formatCount(requests.length)} requests, ${formatBytes(requests.reduce((s, r) => s + r.size, 0))} transferred`}
            >
              Fewer, larger requests usually beat many small ones on HTTP/1.1. On HTTP/2 and HTTP/3 the request count
              matters less than the total bytes and the critical path.
            </Finding>
          </ul>
        </ChartCard>
      </div>

      <ChartCard
        title="Protocols per domain"
        description="How many requests each domain served over each HTTP version, from the requests in the profile."
        legend={legend}
        table={
          <DataTable
            caption="Requests per domain and protocol"
            columns={[
              { label: "Domain" },
              ...protocols.map((p) => ({ label: label(p), align: "right" as const })),
              { label: "Total", align: "right" },
            ]}
            rows={domainRows.map((d) => [
              d.domain,
              ...protocols.map((p) => formatCount(d.counts[p] ?? 0)),
              formatCount(d.total),
            ])}
          />
        }
      >
        <div className="space-y-2">
          {domainRows.map((d) => (
            <div
              key={d.domain}
              className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] items-center gap-4 text-[13px] sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
            >
              <span className="truncate text-neutral-200" title={d.domain}>
                {d.domain}
              </span>
              <div className="relative mr-12 h-3.5">
                <div
                  className="absolute inset-y-0 left-0 flex gap-[2px]"
                  style={{ width: `${(d.total / domainMax) * 100}%` }}
                >
                  {protocols.map((p, i) => {
                    const v = d.counts[p] ?? 0;
                    if (!v) return null;
                    return (
                      <span
                        key={p}
                        className={i === protocols.length - 1 ? "h-full rounded-r-[4px]" : "h-full"}
                        style={{ flexGrow: v, flexBasis: 0, minWidth: 2, backgroundColor: color(p) }}
                        onPointerMove={(e) =>
                          show(
                            e,
                            <TipRows
                              title={d.domain}
                              rows={protocols.map((pp) => ({
                                label: label(pp),
                                value: formatCount(d.counts[pp] ?? 0),
                                color: color(pp),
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
                  className="num absolute top-1/2 -translate-y-1/2 pl-2 text-xs text-neutral-300"
                  style={{ left: `${(d.total / domainMax) * 100}%` }}
                >
                  {formatCount(d.total)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>

      <ChartCard
        title="Priority by protocol"
        description="Request counts by the priority Chrome assigned and the protocol used."
      >
        <DataTable
          caption="Requests by priority and protocol"
          columns={[
            { label: "Priority" },
            ...protocols.map((p) => ({ label: label(p), align: "right" as const })),
            { label: "Total", align: "right" },
          ]}
          rows={priorities.map((pr) => [
            <span key="p" className="capitalize">
              {pr}
            </span>,
            ...protocols.map((p) => formatCount(count((r) => r.priority === pr && r.protocol === p))),
            formatCount(count((r) => r.priority === pr)),
          ])}
        />
      </ChartCard>
      {node}
    </div>
  );
}

function Finding({ title, warn, children }: { title: string; warn?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      {warn ? (
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#f5c451]"
          strokeWidth={1.5}
          aria-label="Needs attention"
        />
      ) : (
        <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-500" />
      )}
      <div>
        <p className="text-neutral-100">{title}</p>
        <p className="mt-1 leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}
