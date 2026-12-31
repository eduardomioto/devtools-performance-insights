import Link from "next/link";
import { getCriticalIssuesCount, getPerformanceScore, getScoreBreakdown } from "@/lib/performance-utils";
import { formatBytes, formatCount, formatMs } from "@/lib/format";
import { getTraceWindow } from "@/lib/timeline";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface PerformanceStatsProps {
  data: ComplexPerformanceData;
}

function scoreTone(score: number) {
  if (score >= 90) return { text: "text-positive", bar: "bg-positive", label: "Good" };
  if (score >= 50) return { text: "text-warning", bar: "bg-warning", label: "Needs work" };
  return { text: "text-destructive", bar: "bg-destructive", label: "Poor" };
}

export function PerformanceStats({ data }: PerformanceStatsProps) {
  const score = getPerformanceScore(data);
  const penalties = getScoreBreakdown(data);
  const critical = getCriticalIssuesCount(data);
  const tone = scoreTone(score);

  const transferred = data.networkRequests.reduce((s, r) => s + r.size, 0);
  const compile = data.wasmModules.reduce((s, m) => s + m.compileTime, 0);
  const glbBytes = data.glbFiles.reduce((s, f) => s + f.size, 0);
  const protocols = data.protocols.length;
  const slowRequests = data.networkRequests.filter((r) => r.duration > 1000).length;

  const events = data.traceEvents ?? [];
  const recordedMs = getTraceWindow(events).durationMs;

  const stats = [
    {
      label: "Requests",
      value: formatCount(data.networkRequests.length),
      sub: `${formatCount(slowRequests)} slower than 1 s`,
    },
    {
      label: "Transferred",
      value: formatBytes(transferred),
      sub: `${formatCount(data.domains.length)} domains · ${protocols} ${protocols === 1 ? "protocol" : "protocols"}`,
    },
    {
      label: "WASM modules",
      value: formatCount(data.wasmModules.length),
      sub: data.wasmModules.length ? `${formatMs(compile)} compiling` : "none found",
    },
    {
      label: "3D models",
      value: formatCount(data.glbFiles.length),
      sub: data.glbFiles.length ? formatBytes(glbBytes) : "none found",
    },
    {
      label: "Recorded",
      value: recordedMs > 0 ? formatMs(recordedMs) : "–",
      sub: `${formatCount(events.length)} trace events`,
    },
    {
      label: "Critical issues",
      value: formatCount(critical),
      sub: critical ? "see the Issues tab" : "nothing critical",
      danger: critical > 0,
    },
  ];

  return (
    <section
      aria-label="Profile summary"
      className="grid gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
    >
      <div className="flex flex-col gap-5 bg-card p-6">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-muted-foreground">Performance score</span>
          <span className={`text-xs ${tone.text}`}>{tone.label}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-6xl font-medium leading-none tracking-tight text-foreground">{score}</span>
          <span className="text-sm text-muted-foreground">/ 100</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-neutral-800"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-label="Performance score"
        >
          <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.max(score, 0)}%` }} />
        </div>
        {penalties.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">What lowers it</p>
            <ul className="space-y-1.5 text-[13px]">
              {penalties.map((p) => (
                <li key={p.label} className="flex items-baseline justify-between gap-4">
                  <span className="text-neutral-300">{p.label}</span>
                  <span className="num shrink-0 text-xs text-muted-foreground">−{p.points}</span>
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
        {stats.map((stat) => (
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
  );
}
