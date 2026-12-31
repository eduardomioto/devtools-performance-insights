import type { ComplexPerformanceData } from "@/types/profiling-type";
import { formatVital, VITAL_ARTICLES, VITAL_NAMES, type VitalKey } from "@/lib/web-vitals";

export type ScoreCategory = "Web Vitals" | "Network" | "WebAssembly" | "3D models";

/** One scoring rule. The /scoring page renders this list, so the page and the score cannot drift apart. */
export interface ScoreRule {
  id: string;
  category: ScoreCategory;
  /** What the rule checks, for the /scoring page. */
  rule: string;
  /** Most points the rule can take. */
  max: number;
  article?: string;
}

export interface ScorePenalty {
  ruleId: string;
  category: ScoreCategory;
  /** What was found, e.g. "LCP 5.80 s is poor". */
  label: string;
  points: number;
  max: number;
  article?: string;
}

const VITAL_WEIGHTS: Record<VitalKey, number> = { LCP: 20, INP: 15, CLS: 15, TBT: 15, FCP: 5, TTFB: 5 };

export const SCORE_RULES: ScoreRule[] = [
  ...(Object.keys(VITAL_WEIGHTS) as VitalKey[]).map((key) => ({
    id: `vital-${key}`,
    category: "Web Vitals" as const,
    rule: `${VITAL_NAMES[key]} (${key}): half the points (rounded up) when it needs improvement, all of them when poor`,
    max: VITAL_WEIGHTS[key],
    article: VITAL_ARTICLES[key],
  })),
  {
    id: "slow-requests",
    category: "Network",
    rule: "1 point for every request that takes longer than 1 s",
    max: 10,
    article: "network-requests",
  },
  {
    id: "request-count",
    category: "Network",
    rule: "3 points above 100 requests, 5 above 200",
    max: 5,
    article: "network-requests",
  },
  {
    id: "failed-requests",
    category: "Network",
    rule: "1 point for every failed request or 4xx/5xx response",
    max: 5,
    article: "network-requests",
  },
  {
    id: "wasm-compile",
    category: "WebAssembly",
    rule: "1 point for every module that compiles in more than 100 ms, 2 above 200 ms",
    max: 10,
    article: "wasm-compile-time",
  },
  {
    id: "glb-size",
    category: "3D models",
    rule: "1 point for every model above 1 MB, 3 above 20 MB",
    max: 10,
    article: "glb-model-weight",
  },
];

/** Sizes are binary megabytes, the same unit formatBytes prints. */
export const MB = 1024 * 1024;

const ruleById = new Map(SCORE_RULES.map((r) => [r.id, r]));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const isFailed = (r: { status: number; failed?: boolean }) => r.failed === true || r.status >= 400;

/** Every rule that took points off, largest first. Each rule is capped, so one problem cannot hide the rest. */
export function getScoreBreakdown(data: ComplexPerformanceData): ScorePenalty[] {
  const out: ScorePenalty[] = [];
  const add = (ruleId: string, label: string, raw: number) => {
    const rule = ruleById.get(ruleId)!;
    const points = Math.min(rule.max, raw);
    if (points > 0) out.push({ ruleId, category: rule.category, label, points, max: rule.max, article: rule.article });
  };

  for (const key of Object.keys(VITAL_WEIGHTS) as VitalKey[]) {
    const v = data.vitals.metrics[key];
    if (v.value === null || v.rating === "good" || v.rating === null) continue;
    const weight = VITAL_WEIGHTS[key];
    const poor = v.rating === "poor";
    add(
      `vital-${key}`,
      `${key} ${formatVital(key, v.value)} ${poor ? "is poor" : "needs improvement"}`,
      poor ? weight : Math.ceil(weight / 2)
    );
  }

  const requests = data.networkRequests;
  const slow = requests.filter((r) => r.duration > 1000).length;
  add("slow-requests", `${plural(slow, "request")} took longer than 1 s`, slow);
  add(
    "request-count",
    `${requests.length} requests, above the ${requests.length > 200 ? 200 : 100} budget`,
    requests.length > 200 ? 5 : requests.length > 100 ? 3 : 0
  );
  const failed = requests.filter(isFailed).length;
  add("failed-requests", `${plural(failed, "request")} failed`, failed);

  const wasmPoints = data.wasmModules.reduce((s, m) => s + (m.compileTime > 200 ? 2 : m.compileTime > 100 ? 1 : 0), 0);
  const slowWasm = data.wasmModules.filter((m) => m.compileTime > 100).length;
  add("wasm-compile", `${plural(slowWasm, "WASM module")} compiled in more than 100 ms`, wasmPoints);

  const glbPoints = data.glbFiles.reduce((s, f) => s + (f.size > 20 * MB ? 3 : f.size > MB ? 1 : 0), 0);
  const bigGlb = data.glbFiles.filter((f) => f.size > MB).length;
  add("glb-size", `${plural(bigGlb, "3D model")} above 1 MB`, glbPoints);

  return out.sort((a, b) => b.points - a.points);
}

export function getPerformanceScore(data: ComplexPerformanceData): number {
  const lost = getScoreBreakdown(data).reduce((sum, p) => sum + p.points, 0);
  return Math.round(Math.max(0, 100 - lost));
}

export type ScoreBand = "good" | "needs-improvement" | "poor";

/** Same bands as Lighthouse: 90+ good, 50–89 needs improvement, below 50 poor. */
export function getScoreBand(score: number): ScoreBand {
  if (score >= 90) return "good";
  if (score >= 50) return "needs-improvement";
  return "poor";
}
