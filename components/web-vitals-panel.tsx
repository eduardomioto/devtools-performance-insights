import Link from "next/link";
import { RatingBadge } from "@/components/status-badge";
import { fileNameFromUrl, formatMs, formatShare } from "@/lib/format";
import {
  CORE_WEB_VITALS,
  formatThreshold,
  formatVital,
  VITAL_ARTICLES,
  VITAL_NAMES,
  VITAL_ORDER,
  VITAL_THRESHOLDS,
  type LcpBreakdown,
  type Vital,
  type VitalKey,
  type WebVitals,
} from "@/lib/web-vitals";

/** Where a value sits on the good / needs improvement / poor ruler (40 / 30 / 30 % of the width). */
function rulerPosition(key: VitalKey, value: number) {
  const { good, poor } = VITAL_THRESHOLDS[key];
  if (value <= good) return (value / good) * 40;
  if (value <= poor) return 40 + ((value - good) / (poor - good)) * 30;
  return Math.min(98, 70 + ((value - poor) / poor) * 30);
}

const MARKER = {
  good: "bg-positive",
  "needs-improvement": "bg-warning",
  poor: "bg-destructive",
} as const;

function VitalCard({ vital }: { vital: Vital }) {
  const { key } = vital;
  const t = VITAL_THRESHOLDS[key];
  const measured = vital.value !== null && vital.rating !== null;

  return (
    <div className="flex min-w-0 flex-col gap-4 bg-card p-5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-foreground" title={VITAL_NAMES[key]}>
          {key}
          {CORE_WEB_VITALS.includes(key) && <span className="sr-only"> (Core Web Vital)</span>}
        </span>
        {measured ? (
          <RatingBadge rating={vital.rating!} />
        ) : (
          <span className="text-xs text-muted-foreground">Not measured</span>
        )}
      </div>

      <span
        className={`text-3xl font-medium leading-none tracking-tight ${measured ? "text-foreground" : "text-neutral-600"}`}
      >
        {measured ? formatVital(key, vital.value!) : "–"}
      </span>

      {measured ? (
        <div className="space-y-2">
          <div className="relative">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full opacity-60" aria-hidden>
              <div className="w-[40%] bg-positive" />
              <div className="w-[30%] bg-warning" />
              <div className="w-[30%] bg-destructive" />
            </div>
            <span
              aria-hidden
              className={`absolute top-1/2 h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${MARKER[vital.rating!]}`}
              style={{ left: `${rulerPosition(key, vital.value!)}%` }}
            />
          </div>
          <p className="num text-[11px] text-muted-foreground">
            good ≤ {formatThreshold(key, t.good)} · poor &gt; {formatThreshold(key, t.poor)}
          </p>
        </div>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">{vital.reason}</p>
      )}

      <Link
        href={`/articles/${VITAL_ARTICLES[key]}`}
        className="mt-auto text-xs text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
      >
        {VITAL_NAMES[key]}
      </Link>
    </div>
  );
}

function LcpSubpartsBar({ breakdown, totalMs }: { breakdown: LcpBreakdown; totalMs: number }) {
  const parts = [
    { key: "ttfb", label: "TTFB", ms: breakdown.ttfbMs },
    ...(breakdown.kind === "image"
      ? [
          { key: "delay", label: "Resource load delay", ms: breakdown.loadDelayMs },
          { key: "load", label: "Resource load duration", ms: breakdown.loadDurationMs },
        ]
      : []),
    { key: "render", label: "Element render delay", ms: breakdown.renderDelayMs },
  ];
  const sum = Math.max(
    parts.reduce((s, p) => s + p.ms, 0),
    totalMs,
    1
  );
  const largestKey = [...parts].sort((a, b) => b.ms - a.ms)[0]?.key;
  const tones = ["bg-neutral-500", "bg-neutral-600", "bg-neutral-400", "bg-neutral-700"];

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-medium text-foreground">
          LCP breakdown
          {breakdown.url ? (
            <span className="num ml-2 font-normal text-muted-foreground" title={breakdown.url}>
              · {fileNameFromUrl(breakdown.url)}
            </span>
          ) : null}
        </h3>
        <span className="num text-xs text-muted-foreground">Total {formatMs(totalMs)}</span>
      </div>

      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-neutral-900" aria-hidden>
        {parts.map((part, idx) => {
          const pct = (part.ms / sum) * 100;
          if (pct <= 0) return null;
          const isBiggest = part.key === largestKey;
          return (
            <div
              key={part.key}
              className={isBiggest ? "bg-signal" : tones[idx % tones.length]}
              style={{ width: `${Math.max(pct, 1.5)}%` }}
              title={`${part.label}: ${formatMs(part.ms)} (${formatShare(part.ms / sum)})`}
            />
          );
        })}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {parts.map((part, idx) => {
          const isBiggest = part.key === largestKey;
          return (
            <div key={part.key} className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${isBiggest ? "bg-signal" : tones[idx % tones.length]}`}
                  aria-hidden
                />
                <span className="truncate">{part.label}</span>
              </dt>
              <dd className="num text-sm font-medium text-foreground">
                {formatMs(part.ms)}{" "}
                <span className="text-xs font-normal text-muted-foreground">{formatShare(part.ms / sum)}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** The six metrics the profile can measure, Core Web Vitals first. */
export function WebVitalsPanel({ vitals }: { vitals: WebVitals }) {
  const lcpMs = vitals.metrics.LCP.value;
  return (
    <section aria-labelledby="vitals-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="vitals-title" className="text-[15px] font-medium text-foreground">
          Web Vitals
        </h2>
        <p className="text-xs text-muted-foreground">
          Measured from this one recording (lab data). Field data from real users can differ.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border bg-border min-[480px]:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        {VITAL_ORDER.map((key) => (
          <VitalCard key={key} vital={vitals.metrics[key]} />
        ))}
      </div>
      {vitals.lcpBreakdown && lcpMs !== null && <LcpSubpartsBar breakdown={vitals.lcpBreakdown} totalMs={lcpMs} />}
    </section>
  );
}
