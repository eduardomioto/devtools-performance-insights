import { diagnose, type Issue, type Severity } from "@/lib/diagnostics";
import { formatBytes, formatCount, formatMs } from "@/lib/format";
import { getPerformanceScore, getScoreBand, isFailed, type ScoreBand } from "@/lib/performance-utils";
import { siteName, siteUrl } from "@/lib/site";
import { formatVital, VITAL_NAMES, VITAL_ORDER, VITAL_THRESHOLDS, type Vital, type VitalKey } from "@/lib/web-vitals";
import type { ComplexPerformanceData } from "@/types/profiling-type";

export type ChangeDirection = "improved" | "regressed" | "unchanged" | "unavailable";

export interface ScoreComparison {
  before: number;
  after: number;
  delta: number;
  beforeBand: ScoreBand;
  afterBand: ScoreBand;
  direction: Exclude<ChangeDirection, "unavailable">;
}

export interface VitalComparison {
  key: VitalKey;
  before: Vital;
  after: Vital;
  delta: number | null;
  percent: number | null;
  direction: ChangeDirection;
}

export interface TotalComparison {
  id: string;
  label: string;
  before: number;
  after: number;
  delta: number;
  percent: number | null;
  unit: "count" | "bytes" | "ms";
  /** "lower" when smaller values are better, "neutral" for descriptive metrics like recording duration. */
  better: "lower" | "neutral";
  direction: ChangeDirection;
}

export interface PersistingIssue {
  id: string;
  category: string;
  beforeSeverity: Severity;
  afterSeverity: Severity;
  beforeTitle: string;
  afterTitle: string;
  article?: string;
  severityChange: Exclude<ChangeDirection, "unavailable">;
}

export interface ProfileComparison {
  beforeLabel: string;
  afterLabel: string;
  score: ScoreComparison;
  vitals: VitalComparison[];
  totals: TotalComparison[];
  issues: {
    resolved: Issue[];
    introduced: Issue[];
    persisting: PersistingIssue[];
  };
}

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };

export function profileLabel(data: ComplexPerformanceData): string {
  return data.source.kind === "sample" ? "Sample profile" : (data.source.fileName ?? "Uploaded profile");
}

function directionForLower(delta: number, epsilon: number): Exclude<ChangeDirection, "unavailable"> {
  if (Math.abs(delta) <= epsilon) return "unchanged";
  return delta < 0 ? "improved" : "regressed";
}

function percentDelta(before: number, after: number): number | null {
  if (!Number.isFinite(before) || !Number.isFinite(after) || before === 0) return null;
  return ((after - before) / Math.abs(before)) * 100;
}

/** Format a signed delta for a Web Vital: "−1.20 s", "+45 ms", "−0.08", "0". */
export function formatVitalDelta(key: VitalKey, delta: number): string {
  const epsilon = VITAL_THRESHOLDS[key].unit === "score" ? 0.004 : 0.5;
  if (Math.abs(delta) <= epsilon) return "0";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${formatVital(key, Math.abs(delta))}`;
}

export function formatTotalValue(value: number, unit: TotalComparison["unit"]): string {
  if (unit === "bytes") return formatBytes(value);
  if (unit === "ms") return formatMs(value);
  return formatCount(value);
}

export function formatTotalDelta(delta: number, unit: TotalComparison["unit"]): string {
  const epsilon = unit === "ms" ? 0.5 : 0;
  if (Math.abs(delta) <= epsilon) return "0";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${formatTotalValue(Math.abs(delta), unit)}`;
}

export function formatPercentDelta(percent: number | null): string | null {
  if (percent === null || !Number.isFinite(percent) || Math.abs(percent) < 0.5) return null;
  const rounded = Math.round(percent);
  if (rounded === 0) return null;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}%`;
}

/** Compare two analysed profiles (before → after): score, Web Vitals, totals and issue diff. */
export function compareProfiles(before: ComplexPerformanceData, after: ComplexPerformanceData): ProfileComparison {
  const beforeScore = getPerformanceScore(before);
  const afterScore = getPerformanceScore(after);
  const scoreDelta = afterScore - beforeScore;

  const vitals: VitalComparison[] = VITAL_ORDER.map((key) => {
    const b = before.vitals.metrics[key];
    const a = after.vitals.metrics[key];
    if (b.value === null || a.value === null) {
      return { key, before: b, after: a, delta: null, percent: null, direction: "unavailable" };
    }
    const delta = a.value - b.value;
    const epsilon = VITAL_THRESHOLDS[key].unit === "score" ? 0.004 : 0.5;
    return {
      key,
      before: b,
      after: a,
      delta,
      percent: percentDelta(b.value, a.value),
      direction: directionForLower(delta, epsilon),
    };
  });

  const makeTotal = (
    id: string,
    label: string,
    b: number,
    a: number,
    unit: TotalComparison["unit"],
    better: TotalComparison["better"] = "lower"
  ): TotalComparison => {
    const delta = a - b;
    const epsilon = unit === "ms" ? 0.5 : 0;
    const direction =
      better === "neutral"
        ? Math.abs(delta) <= epsilon
          ? "unchanged"
          : "unavailable"
        : directionForLower(delta, epsilon);
    return { id, label, before: b, after: a, delta, percent: percentDelta(b, a), unit, better, direction };
  };

  const beforeBytes = before.networkRequests.reduce((s, r) => s + r.size, 0);
  const afterBytes = after.networkRequests.reduce((s, r) => s + r.size, 0);
  const beforeSlow = before.networkRequests.filter((r) => r.duration > 1000).length;
  const afterSlow = after.networkRequests.filter((r) => r.duration > 1000).length;
  const beforeFailed = before.networkRequests.filter(isFailed).length;
  const afterFailed = after.networkRequests.filter(isFailed).length;
  const beforeWasm = before.wasmModules.reduce((s, m) => s + m.compileTime, 0);
  const afterWasm = after.wasmModules.reduce((s, m) => s + m.compileTime, 0);
  const beforeGlb = before.glbFiles.reduce((s, g) => s + g.size, 0);
  const afterGlb = after.glbFiles.reduce((s, g) => s + g.size, 0);

  const totals: TotalComparison[] = [
    makeTotal("requests", "Requests", before.networkRequests.length, after.networkRequests.length, "count"),
    makeTotal("slow-requests", "Slow requests (> 1 s)", beforeSlow, afterSlow, "count"),
    makeTotal("failed-requests", "Failed requests", beforeFailed, afterFailed, "count"),
    makeTotal("transferred", "Transferred", beforeBytes, afterBytes, "bytes"),
    makeTotal(
      "long-tasks",
      "Long tasks (> 50 ms)",
      before.vitals.longTasks.length,
      after.vitals.longTasks.length,
      "count"
    ),
  ];
  if (before.wasmModules.length > 0 || after.wasmModules.length > 0) {
    totals.push(makeTotal("wasm-compile", "WASM compile time", beforeWasm, afterWasm, "ms"));
  }
  if (before.glbFiles.length > 0 || after.glbFiles.length > 0) {
    totals.push(makeTotal("glb-weight", "3D model weight", beforeGlb, afterGlb, "bytes"));
  }
  totals.push(
    makeTotal("recorded", "Recorded duration", before.timeline.durationMs, after.timeline.durationMs, "ms", "neutral")
  );

  const beforeDiag = diagnose(before);
  const afterDiag = diagnose(after);
  const beforeById = new Map(beforeDiag.issues.map((i) => [i.id, i]));
  const afterById = new Map(afterDiag.issues.map((i) => [i.id, i]));

  const resolved = beforeDiag.issues.filter((i) => !afterById.has(i.id));
  const introduced = afterDiag.issues.filter((i) => !beforeById.has(i.id));
  const persisting: PersistingIssue[] = [];
  for (const afterIssue of afterDiag.issues) {
    const beforeIssue = beforeById.get(afterIssue.id);
    if (!beforeIssue) continue;
    const rankDelta = SEVERITY_RANK[afterIssue.severity] - SEVERITY_RANK[beforeIssue.severity];
    persisting.push({
      id: afterIssue.id,
      category: afterIssue.category,
      beforeSeverity: beforeIssue.severity,
      afterSeverity: afterIssue.severity,
      beforeTitle: beforeIssue.title,
      afterTitle: afterIssue.title,
      article: afterIssue.article,
      severityChange: rankDelta > 0 ? "improved" : rankDelta < 0 ? "regressed" : "unchanged",
    });
  }

  return {
    beforeLabel: profileLabel(before),
    afterLabel: profileLabel(after),
    score: {
      before: beforeScore,
      after: afterScore,
      delta: scoreDelta,
      beforeBand: getScoreBand(beforeScore),
      afterBand: getScoreBand(afterScore),
      direction: scoreDelta > 0 ? "improved" : scoreDelta < 0 ? "regressed" : "unchanged",
    },
    vitals,
    totals,
    issues: { resolved, introduced, persisting },
  };
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

function mdTable(columns: string[], rows: string[][], numeric: number[] = []) {
  const head = `| ${columns.map((c) => cell(c)).join(" | ")} |`;
  const sep = `| ${columns.map((_, i) => (numeric.includes(i) ? "---:" : "---")).join(" | ")} |`;
  return [head, sep, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");
}

/** Markdown summary of a before/after comparison, ready to paste into a pull request. */
export function buildComparisonMarkdown(cmp: ProfileComparison, generatedAt = new Date()): string {
  const scoreSign = cmp.score.delta > 0 ? "+" : cmp.score.delta < 0 ? "−" : "";
  const scoreChange = cmp.score.delta === 0 ? "no change" : `${scoreSign}${Math.abs(cmp.score.delta)} pts`;
  const lines: string[] = [
    `# Performance comparison: ${cmp.beforeLabel} → ${cmp.afterLabel}`,
    "",
    `Score **${cmp.score.before}/100 → ${cmp.score.after}/100** (${scoreChange}) · ${cmp.issues.resolved.length} resolved · ${cmp.issues.introduced.length} new · ${cmp.issues.persisting.length} unchanged`,
    "",
    "## Web Vitals",
    "",
    mdTable(
      ["Metric", "Before", "After", "Change"],
      cmp.vitals.map((v) => {
        const pct = formatPercentDelta(v.percent);
        const change = v.delta === null ? "–" : `${formatVitalDelta(v.key, v.delta)}${pct ? ` (${pct})` : ""}`;
        return [
          `${VITAL_NAMES[v.key]} (${v.key})`,
          v.before.value === null ? "not measured" : formatVital(v.key, v.before.value),
          v.after.value === null ? "not measured" : formatVital(v.key, v.after.value),
          change,
        ];
      }),
      [1, 2, 3]
    ),
    "",
    "## Totals",
    "",
    mdTable(
      ["Metric", "Before", "After", "Change"],
      cmp.totals.map((t) => {
        const pct = formatPercentDelta(t.percent);
        const change = `${formatTotalDelta(t.delta, t.unit)}${pct ? ` (${pct})` : ""}`;
        return [t.label, formatTotalValue(t.before, t.unit), formatTotalValue(t.after, t.unit), change];
      }),
      [1, 2, 3]
    ),
    "",
  ];

  if (cmp.issues.resolved.length) {
    lines.push("## Resolved issues", "", ...cmp.issues.resolved.map((i) => `- ${i.title}`), "");
  }
  if (cmp.issues.introduced.length) {
    lines.push("## New issues", "", ...cmp.issues.introduced.map((i) => `- ${i.title}`), "");
  }
  if (cmp.issues.persisting.length) {
    lines.push(
      "## Still present",
      "",
      ...cmp.issues.persisting.map((i) =>
        i.beforeTitle === i.afterTitle ? `- ${i.afterTitle}` : `- ${i.beforeTitle} → ${i.afterTitle}`
      ),
      ""
    );
  }

  lines.push("---", "", `Generated by ${siteName} (${siteUrl}) on ${generatedAt.toISOString().slice(0, 10)}.`, "");
  return lines.join("\n");
}
