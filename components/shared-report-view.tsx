"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, CheckCircle2, Link2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RatingBadge, SeverityBadge } from "@/components/status-badge";
import { WebVitalsPanel } from "@/components/web-vitals-panel";
import { formatBytes, formatCount, formatMs } from "@/lib/format";
import { getScoreBand } from "@/lib/performance-utils";
import { sharedReportToWebVitals, type SharedReport } from "@/lib/share";

const BAR = { good: "bg-positive", "needs-improvement": "bg-warning", poor: "bg-destructive" } as const;

interface SharedReportViewProps {
  report: SharedReport;
  onAnalyzeOwn: () => void;
}

/** Read-only summary decoded completely in the browser from a shareable URL hash. */
export function SharedReportView({ report, onAnalyzeOwn }: SharedReportViewProps) {
  const [copied, setCopied] = useState(false);
  const band = getScoreBand(report.score);
  const vitals = useMemo(() => sharedReportToWebVitals(report), [report]);
  const { stats, counts } = report;

  const cards = [
    {
      label: "Requests",
      value: formatCount(stats.requests),
      sub: `${formatCount(stats.slowRequests)} slower than 1 s`,
    },
    {
      label: "Transferred",
      value: formatBytes(stats.transferredBytes),
      sub: `${formatCount(stats.domains)} domains · ${stats.protocols} ${stats.protocols === 1 ? "protocol" : "protocols"}`,
    },
    {
      label: "WASM modules",
      value: formatCount(stats.wasmModules),
      sub: stats.wasmModules ? `${formatMs(stats.wasmCompileMs)} compiling` : "none found",
    },
    {
      label: "3D models",
      value: formatCount(stats.glbFiles),
      sub: stats.glbFiles ? formatBytes(stats.glbBytes) : "none found",
    },
    {
      label: "Recorded",
      value: report.recordedMs > 0 ? formatMs(report.recordedMs) : "–",
      sub: `${formatCount(stats.traceEvents)} trace events`,
    },
    {
      label: "Issues",
      value: formatCount(counts.critical),
      sub: `critical · ${formatCount(counts.warning)} warnings · ${formatCount(counts.info)} info`,
      danger: counts.critical > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Shared performance summary</h1>

      {/* Shared banner */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="num min-w-0 text-xs text-muted-foreground">
          <span className="text-foreground">Shared summary</span> · {report.name}
          {report.recordedMs > 0 ? ` · ${formatMs(report.recordedMs)} recorded` : ""} · decoded from this URL in your
          browser
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="h-8 rounded-[8px] border"
            onClick={() =>
              void navigator.clipboard?.writeText(window.location.href).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
            }
          >
            {copied ? (
              <Check className="mr-1.5 h-3.5 w-3.5" />
            ) : (
              <Link2 className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            {copied ? "Link copied" : "Copy link"}
          </Button>
          <Button size="sm" className="h-8 rounded-[8px]" onClick={onAnalyzeOwn}>
            <Upload className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
            Analyze a profile
          </Button>
        </div>
      </div>

      {/* Score + stats */}
      <section
        aria-label="Profile summary"
        className="grid gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
      >
        <div className="flex flex-col gap-5 bg-card p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] text-muted-foreground">Performance score</span>
            <RatingBadge rating={band} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-medium leading-none tracking-tight text-foreground">{report.score}</span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-neutral-800"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={report.score}
            aria-label="Performance score"
          >
            <div className={`h-full rounded-full ${BAR[band]}`} style={{ width: `${Math.max(report.score, 0)}%` }} />
          </div>
          {report.penalties.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">What lowers it</p>
              <ul className="space-y-1.5 text-[13px]">
                {report.penalties.map((p) => (
                  <li key={p.label} className="flex items-baseline justify-between gap-4">
                    <span className="text-neutral-300">{p.label}</span>
                    <span className="num shrink-0 text-xs text-muted-foreground">
                      −{p.points}
                      <span className="text-neutral-600"> / {p.max}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                href="/scoring"
                className="inline-block pt-1 text-xs text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
              >
                How the score works
              </Link>
            </div>
          ) : (
            <p className="text-[13px] text-neutral-300">No scoring rule was triggered.</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-px sm:grid-cols-3">
          {cards.map((stat) => (
            <div key={stat.label} className="flex flex-col justify-between gap-6 bg-card p-5">
              <span className="text-[13px] text-muted-foreground">{stat.label}</span>
              <div>
                <span
                  className={`block text-3xl font-medium leading-none tracking-tight ${stat.danger ? "text-destructive" : "text-foreground"}`}
                >
                  {stat.value}
                </span>
                <span className="mt-2 block text-xs text-muted-foreground">{stat.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Web Vitals */}
      <WebVitalsPanel vitals={vitals} />

      {/* Issues */}
      <section aria-labelledby="shared-issues-title" className="space-y-3">
        <h2 id="shared-issues-title" className="text-[15px] font-medium text-foreground">
          Findings <span className="num text-muted-foreground">{report.issues.length}</span>
        </h2>
        {report.issues.length === 0 ? (
          <div className="rounded-xl border bg-card p-5 text-[13px] text-muted-foreground">
            Nothing in this shared summary crossed a threshold.
          </div>
        ) : (
          <div className="space-y-3">
            {report.issues.map((issue) => (
              <article key={issue.id} className="space-y-2 rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <SeverityBadge severity={issue.severity} />
                  <span className="text-xs text-muted-foreground">{issue.category}</span>
                </div>
                <h3 className="text-[15px] font-medium text-foreground">{issue.title}</h3>
                {issue.summary && (
                  <p className="max-w-3xl text-[13px] leading-relaxed text-neutral-300">{issue.summary}</p>
                )}
                {issue.article && (
                  <Link
                    href={`/articles/${issue.article}`}
                    className="inline-block text-xs text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Read about this metric
                  </Link>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Passed */}
      {report.passed.length > 0 && (
        <section aria-labelledby="shared-passed-title" className="rounded-xl border bg-card p-5">
          <h2 id="shared-passed-title" className="mb-3 text-[15px] font-medium text-foreground">
            Passed <span className="num text-muted-foreground">{report.passed.length}</span>
          </h2>
          <ul className="grid gap-x-8 gap-y-2 text-[13px] md:grid-cols-2">
            {report.passed.map((p) => (
              <li key={p.title} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" strokeWidth={1.75} aria-hidden />
                <span>
                  <span className="text-foreground">{p.title}</span>
                  {p.detail ? <span className="text-muted-foreground"> · {p.detail}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        Shared links carry only the summary numbers and findings inside the URL hash. Raw traces, request URLs and
        charts never leave the sender&apos;s browser.
      </p>
    </div>
  );
}
