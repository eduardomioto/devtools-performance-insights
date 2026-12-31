"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ChartCard, DataTable } from "@/components/charts/chart-card";
import { chart } from "@/lib/chart-theme";
import { formatBytes, formatCount, formatMs } from "@/lib/format";
import type { DomainInfo } from "@/types/profiling-type";

const SLOW_RESPONSE_MS = 1000;
const TOP = 8;

/** Ranked list: requests per domain as bars (one hue), with transfer size and response time beside them. */
export function DomainDistributionChart({ domains }: { domains: DomainInfo[] }) {
  const [all, setAll] = useState(false);

  if (domains.length === 0) {
    return (
      <ChartCard title="Domains" description="No domain information in this profile.">
        <div className="py-6" />
      </ChartCard>
    );
  }

  const rows = [...domains].sort((a, b) => b.requests - a.requests);
  const max = rows[0]?.requests || 1;
  const visible = all ? rows : rows.slice(0, TOP);

  return (
    <ChartCard
      title="Domains"
      description="Requests per domain, ranked. Transfer size and average response time on the right."
      meta={
        <span>
          <span className="num text-foreground">{formatCount(domains.length)}</span> domains
        </span>
      }
      table={
        <DataTable
          caption="Requests by domain"
          columns={[
            { label: "Domain" },
            { label: "Requests", align: "right" },
            { label: "Transferred", align: "right" },
            { label: "Avg response", align: "right" },
            { label: "Protocols" },
          ]}
          rows={rows.map((d) => [
            d.domain,
            formatCount(d.requests),
            formatBytes(d.totalSize),
            formatMs(d.avgResponseTime),
            d.protocols.join(", "),
          ])}
        />
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-2.5 text-[13px]">
        <span className="text-xs text-muted-foreground">Domain · requests</span>
        <span className="text-right text-xs text-muted-foreground">Transferred</span>
        <span className="text-right text-xs text-muted-foreground">Avg response</span>
        {visible.map((d) => {
          const slow = d.avgResponseTime > SLOW_RESPONSE_MS;
          return (
            <div key={d.domain} className="contents">
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-neutral-200" title={d.domain}>
                    {d.domain}
                  </span>
                  <span className="num shrink-0 text-neutral-300">{formatCount(d.requests)}</span>
                </div>
                <span className="mt-1.5 block h-1.5 rounded-full" style={{ backgroundColor: chart.track }}>
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${(d.requests / max) * 100}%`, backgroundColor: chart.accent }}
                  />
                </span>
              </div>
              <span className="num text-right text-muted-foreground">{formatBytes(d.totalSize)}</span>
              <span
                className={`num flex items-center justify-end gap-1.5 ${slow ? "text-[#f5c451]" : "text-neutral-300"}`}
              >
                {slow && <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.5} aria-label="Slow" />}
                {formatMs(d.avgResponseTime)}
              </span>
            </div>
          );
        })}
      </div>
      {rows.length > TOP && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-4 text-[13px] text-neutral-300 transition-colors hover:text-foreground"
        >
          {all ? `Show the top ${TOP}` : `Show all ${rows.length} domains`}
        </button>
      )}
    </ChartCard>
  );
}
