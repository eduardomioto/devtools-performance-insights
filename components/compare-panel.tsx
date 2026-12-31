"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Link2,
  Minus,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RatingBadge, SeverityBadge } from "@/components/status-badge";
import type { ProgressPhase } from "@/hooks/use-performance-data";
import {
  buildComparisonMarkdown,
  formatPercentDelta,
  formatTotalDelta,
  formatTotalValue,
  formatVitalDelta,
  type ChangeDirection,
  type ProfileComparison,
} from "@/lib/compare";
import { formatCount } from "@/lib/format";
import { buildCompareShareUrl } from "@/lib/share";
import { formatVital, VITAL_ARTICLES, VITAL_NAMES } from "@/lib/web-vitals";

interface ComparePanelProps {
  comparison: ProfileComparison;
  onSwap?: () => void;
  onReplaceAfter?: () => void;
  onClose: () => void;
  sharedMode?: boolean;
  isComparing?: boolean;
  compareProgress?: number;
  comparePhase?: ProgressPhase | null;
  compareError?: string | null;
}

const PHASE_LABEL: Record<ProgressPhase, string> = {
  reading: "Reading comparison file",
  parsing: "Parsing comparison JSON",
  analyzing: "Measuring Web Vitals and requests",
};

function downloadMarkdown(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DeltaPill({
  text,
  percent,
  direction,
  higherIsBetter = false,
}: {
  text: string;
  percent?: string | null;
  direction: ChangeDirection;
  higherIsBetter?: boolean;
}) {
  if (direction === "unavailable") {
    return <span className="num text-xs text-muted-foreground">{text}</span>;
  }
  if (direction === "unchanged") {
    return (
      <span className="num inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
        {text}
      </span>
    );
  }
  const improved = direction === "improved";
  const Icon = higherIsBetter ? (improved ? ArrowUpRight : ArrowDownRight) : improved ? ArrowDownRight : ArrowUpRight;

  return (
    <span
      className={`num inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium ${improved ? "text-positive" : "text-destructive"}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span>{text}</span>
      {percent ? <span className="font-normal opacity-80">({percent})</span> : null}
    </span>
  );
}

/** Side-by-side comparison of two analysed profiles: score, Web Vitals, totals and issue diff. */
export function ComparePanel({
  comparison,
  onSwap,
  onReplaceAfter,
  onClose,
  sharedMode = false,
  isComparing = false,
  compareProgress = 0,
  comparePhase = null,
  compareError = null,
}: ComparePanelProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const { score, vitals, totals, issues } = comparison;

  const handleShareDiff = async () => {
    const url = sharedMode ? window.location.href : await buildCompareShareUrl(comparison, window.location.href);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      if (!sharedMode) window.history.replaceState(null, "", url.slice(url.indexOf("#")));
    }
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  const scoreDeltaText = score.delta === 0 ? "No change" : `${score.delta > 0 ? "+" : "−"}${Math.abs(score.delta)} pts`;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="space-y-3">
        {sharedMode && (
          <div className="rounded-xl border bg-card px-4 py-2.5 text-xs text-muted-foreground">
            <span className="text-foreground">Shared comparison</span> · decoded from this URL in your browser · no
            trace data was uploaded
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded border bg-card px-2 py-0.5 text-foreground">Before</span>
            <span className="num max-w-[16rem] truncate text-foreground" title={comparison.beforeLabel}>
              {comparison.beforeLabel}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="rounded border bg-card px-2 py-0.5 text-foreground">After</span>
            <span className="num max-w-[16rem] truncate text-foreground" title={comparison.afterLabel}>
              {comparison.afterLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!sharedMode && onSwap && (
              <Button variant="secondary" size="sm" className="h-8 rounded-[8px] border" onClick={onSwap}>
                <ArrowLeftRight className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                Swap
              </Button>
            )}
            {!sharedMode && onReplaceAfter && (
              <Button
                variant="secondary"
                size="sm"
                className="h-8 rounded-[8px] border"
                disabled={isComparing}
                onClick={onReplaceAfter}
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                Change after
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="h-8 rounded-[8px] border"
              onClick={() => void handleShareDiff()}
              title="Copy a privacy-safe comparison link encoded in the URL hash"
            >
              {shared ? (
                <Check className="mr-1.5 h-3.5 w-3.5" />
              ) : (
                <Link2 className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              {shared ? "Link copied" : "Share diff"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 rounded-[8px] border"
              onClick={() =>
                void navigator.clipboard?.writeText(buildComparisonMarkdown(comparison)).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                })
              }
            >
              {copied ? (
                <Check className="mr-1.5 h-3.5 w-3.5" />
              ) : (
                <Copy className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              {copied ? "Copied" : "Copy diff"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 rounded-[8px] border"
              onClick={() => downloadMarkdown("perfinsights-comparison.md", buildComparisonMarkdown(comparison))}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
              Markdown
            </Button>
            {sharedMode ? (
              <Button size="sm" className="h-8 rounded-[8px]" onClick={onClose}>
                <Upload className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                Analyze a profile
              </Button>
            ) : (
              <Button variant="ghost" size="sm" className="h-8 rounded-[8px]" onClick={onClose}>
                <X className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                Exit compare
              </Button>
            )}
          </div>
        </div>

        {isComparing && (
          <div className="flex items-center gap-3 text-xs text-neutral-400" role="status" aria-live="polite">
            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-700 border-t-signal" />
            {comparePhase ? PHASE_LABEL[comparePhase] : "Loading comparison profile"}
            <span className="num text-muted-foreground">{compareProgress}%</span>
          </div>
        )}

        {compareError && (
          <Alert className="border-destructive/30 bg-destructive/[0.06]">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-sm text-foreground">{compareError}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Top summary: Score delta + Issues delta */}
      <section
        aria-label="Comparison summary"
        className="grid gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-2"
      >
        <div className="flex flex-col justify-between gap-5 bg-card p-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">Performance score</span>
            <DeltaPill text={scoreDeltaText} direction={score.direction} higherIsBetter />
          </div>
          <div className="flex flex-wrap items-end gap-5">
            <div>
              <span className="block text-xs text-muted-foreground">Before</span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="num text-4xl font-medium leading-none tracking-tight text-neutral-300">
                  {score.before}
                </span>
                <span className="text-xs text-muted-foreground">/ 100</span>
              </div>
              <div className="mt-2">
                <RatingBadge rating={score.beforeBand} />
              </div>
            </div>
            <ArrowRight className="mb-4 h-5 w-5 text-muted-foreground" aria-hidden />
            <div>
              <span className="block text-xs text-muted-foreground">After</span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="num text-5xl font-medium leading-none tracking-tight text-foreground">
                  {score.after}
                </span>
                <span className="text-xs text-muted-foreground">/ 100</span>
              </div>
              <div className="mt-2">
                <RatingBadge rating={score.afterBand} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-px bg-border">
          <div className="flex flex-col justify-between gap-4 bg-card p-5">
            <span className="text-[13px] text-muted-foreground">Resolved</span>
            <div>
              <span
                className={`num block text-3xl font-medium leading-none ${issues.resolved.length > 0 ? "text-positive" : "text-foreground"}`}
              >
                {formatCount(issues.resolved.length)}
              </span>
              <span className="mt-2 block text-xs text-muted-foreground">issues gone</span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-4 bg-card p-5">
            <span className="text-[13px] text-muted-foreground">New</span>
            <div>
              <span
                className={`num block text-3xl font-medium leading-none ${issues.introduced.length > 0 ? "text-destructive" : "text-foreground"}`}
              >
                {formatCount(issues.introduced.length)}
              </span>
              <span className="mt-2 block text-xs text-muted-foreground">issues added</span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-4 bg-card p-5">
            <span className="text-[13px] text-muted-foreground">Still present</span>
            <div>
              <span className="num block text-3xl font-medium leading-none text-foreground">
                {formatCount(issues.persisting.length)}
              </span>
              <span className="mt-2 block text-xs text-muted-foreground">in both profiles</span>
            </div>
          </div>
        </div>
      </section>

      {/* Web Vitals comparison */}
      <section aria-labelledby="compare-vitals-title" className="space-y-3">
        <h2 id="compare-vitals-title" className="text-[15px] font-medium text-foreground">
          Web Vitals
        </h2>
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-5 py-3 font-normal">Metric</th>
                <th className="px-4 py-3 text-right font-normal">Before</th>
                <th className="px-4 py-3 text-right font-normal">After</th>
                <th className="px-5 py-3 text-right font-normal">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {vitals.map((v) => (
                <tr key={v.key}>
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/articles/${VITAL_ARTICLES[v.key]}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {v.key}
                    </Link>
                    <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{VITAL_NAMES[v.key]}</span>
                  </td>
                  <td className="num whitespace-nowrap px-3 py-3.5 text-right sm:px-4">
                    <div className="flex flex-col items-end gap-1">
                      <span className={v.before.value === null ? "text-muted-foreground" : "text-neutral-300"}>
                        {v.before.value === null ? "–" : formatVital(v.key, v.before.value)}
                      </span>
                      {v.before.rating && <RatingBadge rating={v.before.rating} className="whitespace-nowrap" />}
                    </div>
                  </td>
                  <td className="num whitespace-nowrap px-3 py-3.5 text-right sm:px-4">
                    <div className="flex flex-col items-end gap-1">
                      <span className={v.after.value === null ? "text-muted-foreground" : "text-foreground"}>
                        {v.after.value === null ? "–" : formatVital(v.key, v.after.value)}
                      </span>
                      {v.after.rating && <RatingBadge rating={v.after.rating} className="whitespace-nowrap" />}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-right sm:px-5">
                    <DeltaPill
                      text={v.delta === null ? "–" : formatVitalDelta(v.key, v.delta)}
                      percent={formatPercentDelta(v.percent)}
                      direction={v.direction}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Totals comparison */}
      <section aria-labelledby="compare-totals-title" className="space-y-3">
        <h2 id="compare-totals-title" className="text-[15px] font-medium text-foreground">
          Network &amp; workload totals
        </h2>
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-5 py-3 font-normal">Metric</th>
                <th className="px-4 py-3 text-right font-normal">Before</th>
                <th className="px-4 py-3 text-right font-normal">After</th>
                <th className="px-5 py-3 text-right font-normal">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {totals.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 text-foreground">{t.label}</td>
                  <td className="num px-4 py-3 text-right text-neutral-300">{formatTotalValue(t.before, t.unit)}</td>
                  <td className="num px-4 py-3 text-right text-foreground">{formatTotalValue(t.after, t.unit)}</td>
                  <td className="px-5 py-3 text-right">
                    <DeltaPill
                      text={formatTotalDelta(t.delta, t.unit)}
                      percent={formatPercentDelta(t.percent)}
                      direction={t.direction}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Issue diff */}
      <section aria-labelledby="compare-issues-title" className="space-y-3">
        <h2 id="compare-issues-title" className="text-[15px] font-medium text-foreground">
          Issue changes
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
              <CheckCircle2 className="h-4 w-4 text-positive" strokeWidth={1.75} aria-hidden />
              Resolved <span className="num text-xs text-muted-foreground">{issues.resolved.length}</span>
            </h3>
            {issues.resolved.length > 0 ? (
              <ul className="space-y-2.5 text-[13px]">
                {issues.resolved.map((i) => (
                  <li key={i.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={i.severity} />
                      <span className="text-foreground">{i.title}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No issues from the before profile were resolved.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
              <XCircle className="h-4 w-4 text-destructive" strokeWidth={1.75} aria-hidden />
              New <span className="num text-xs text-muted-foreground">{issues.introduced.length}</span>
            </h3>
            {issues.introduced.length > 0 ? (
              <ul className="space-y-2.5 text-[13px]">
                {issues.introduced.map((i) => (
                  <li key={i.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={i.severity} />
                      <span className="text-foreground">{i.title}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No new issues appeared in the after profile.</p>
            )}
          </div>
        </div>

        {issues.persisting.length > 0 && (
          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-3 text-sm font-medium text-foreground">
              Still present <span className="num text-xs text-muted-foreground">{issues.persisting.length}</span>
            </h3>
            <ul className="divide-y text-[13px]">
              {issues.persisting.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-foreground">{i.afterTitle}</p>
                    {i.beforeTitle !== i.afterTitle && (
                      <p className="text-xs text-muted-foreground">Was: {i.beforeTitle}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {i.beforeSeverity !== i.afterSeverity ? (
                      <>
                        <SeverityBadge severity={i.beforeSeverity} />
                        <ArrowRight className="h-3 w-3 text-muted-foreground" aria-hidden />
                        <SeverityBadge severity={i.afterSeverity} />
                      </>
                    ) : (
                      <SeverityBadge severity={i.afterSeverity} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
