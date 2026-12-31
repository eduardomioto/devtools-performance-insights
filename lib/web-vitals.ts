import { eventData, unionIntervals, type Milestone, type TraceEvent, type TraceWindow } from "@/lib/timeline";
import type { NetworkRequest, ScriptAttribution } from "@/types/profiling-type";

export type Rating = "good" | "needs-improvement" | "poor";
export type VitalKey = "LCP" | "INP" | "CLS" | "FCP" | "TTFB" | "TBT";

/** Thresholds from web.dev (LCP, INP, CLS, FCP, TTFB) and Lighthouse (TBT). Value <= good is good, > poor is poor. */
export const VITAL_THRESHOLDS: Record<VitalKey, { good: number; poor: number; unit: "ms" | "score" }> = {
  LCP: { good: 2500, poor: 4000, unit: "ms" },
  INP: { good: 200, poor: 500, unit: "ms" },
  CLS: { good: 0.1, poor: 0.25, unit: "score" },
  TBT: { good: 200, poor: 600, unit: "ms" },
  FCP: { good: 1800, poor: 3000, unit: "ms" },
  TTFB: { good: 800, poor: 1800, unit: "ms" },
};

/** Display order: the three Core Web Vitals first. */
export const VITAL_ORDER: VitalKey[] = ["LCP", "INP", "CLS", "FCP", "TTFB", "TBT"];
export const CORE_WEB_VITALS: VitalKey[] = ["LCP", "INP", "CLS"];

export const VITAL_NAMES: Record<VitalKey, string> = {
  LCP: "Largest Contentful Paint",
  INP: "Interaction to Next Paint",
  CLS: "Cumulative Layout Shift",
  TBT: "Total Blocking Time",
  FCP: "First Contentful Paint",
  TTFB: "Time to First Byte",
};

/** Article slug on /articles for each metric. */
export const VITAL_ARTICLES: Record<VitalKey, string> = {
  LCP: "largest-contentful-paint",
  INP: "interaction-to-next-paint",
  CLS: "cumulative-layout-shift",
  TBT: "total-blocking-time",
  FCP: "first-contentful-paint",
  TTFB: "time-to-first-byte",
};

export function rate(key: VitalKey, value: number): Rating {
  const t = VITAL_THRESHOLDS[key];
  if (value <= t.good) return "good";
  if (value <= t.poor) return "needs-improvement";
  return "poor";
}

export interface Vital {
  key: VitalKey;
  /** null when the profile cannot measure it; `reason` says why. */
  value: number | null;
  rating: Rating | null;
  reason?: string;
}

export interface LongTask {
  /** ms from the start of the recording */
  start: number;
  duration: number;
  /** Script that did most of the work inside the task, when the trace says. */
  url?: string;
}

export interface LayoutShift {
  start: number;
  score: number;
}

export interface Interaction {
  start: number;
  duration: number;
  type: string;
}

export interface LcpBreakdown {
  ttfbMs: number;
  loadDelayMs: number;
  loadDurationMs: number;
  renderDelayMs: number;
  kind: "image" | "text";
  url?: string;
}

export interface WebVitals {
  metrics: Record<VitalKey, Vital>;
  longTasks: LongTask[];
  /** Shifts of the worst session window (the one that sets CLS). */
  layoutShifts: LayoutShift[];
  /** Slowest interactions first. */
  interactions: Interaction[];
  lcpElement?: { type?: string; url?: string; size?: number };
  /** Official 4-part LCP breakdown (TTFB, resource load delay, load duration, element render delay). */
  lcpBreakdown?: LcpBreakdown;
}

const LONG_TASK_MS = 50;
const TASK_NAMES = new Set(["RunTask", "ThreadControllerImpl::RunTask", "ThreadControllerImpl::DoWork"]);
const ATTRIBUTION_NAMES = new Set(["EvaluateScript", "FunctionCall", "v8.compile", "TimerFire", "EventDispatch"]);

const WASM_NAME = /^v8\.wasm\./;

const threadKey = (e: TraceEvent) => `${e.pid ?? 0}:${e.tid ?? 0}`;

/**
 * The renderer main thread of the page: among threads named CrRendererMain (or all threads when the
 * profile has no thread names), the one that spent the most time in tasks.
 */
export function findMainThread(events: TraceEvent[]): string | null {
  const named = new Set<string>();
  const taskTime = new Map<string, number>();
  for (const e of events) {
    if (e.ph === "M" && e.name === "thread_name" && e.args?.name === "CrRendererMain") named.add(threadKey(e));
    if (e.name && TASK_NAMES.has(e.name) && e.dur) {
      const k = threadKey(e);
      taskTime.set(k, (taskTime.get(k) ?? 0) + e.dur);
    }
  }
  let best: string | null = null;
  let bestTime = -1;
  for (const [k, t] of taskTime) {
    if (named.size > 0 && !named.has(k)) continue;
    if (t > bestTime) {
      best = k;
      bestTime = t;
    }
  }
  if (best === null && named.size > 0) best = [...named][0];
  return best;
}

/** Tasks longer than 50 ms on the main thread, in start order. Nested tasks are counted once. */
export function getLongTasks(events: TraceEvent[], window: TraceWindow, mainThread = findMainThread(events)) {
  if (!mainThread) return [];
  const tasks: TraceEvent[] = [];
  const scripts: TraceEvent[] = [];
  for (const e of events) {
    if (threadKey(e) !== mainThread || typeof e.ts !== "number" || !e.dur) continue;
    if (e.name && TASK_NAMES.has(e.name) && e.dur > LONG_TASK_MS * 1000) tasks.push(e);
    else if (e.name && (ATTRIBUTION_NAMES.has(e.name) || WASM_NAME.test(e.name))) scripts.push(e);
  }
  tasks.sort((a, b) => a.ts! - b.ts!);
  scripts.sort((a, b) => a.ts! - b.ts!);

  const out: LongTask[] = [];
  let lastEnd = -Infinity;
  let si = 0;
  for (const t of tasks) {
    const start = t.ts!;
    const end = start + t.dur!;
    if (start < lastEnd) continue;
    lastEnd = end;
    // Script inside the task that ran longest, as a pointer to the culprit.
    while (si < scripts.length && scripts[si].ts! < start) si++;
    let url: string | undefined;
    let longest = 0;
    for (let j = si; j < scripts.length && scripts[j].ts! < end; j++) {
      const raw = eventData(scripts[j]).url ?? scripts[j].args?.url;
      const u = typeof raw === "string" && raw ? raw : undefined;
      if (u && scripts[j].dur! > longest) {
        longest = scripts[j].dur!;
        url = u;
      }
    }
    out.push({ start: (start - window.originUs) / 1000, duration: t.dur! / 1000, url });
  }
  return out;
}

/** Lighthouse-style TBT: for every long task after FCP, the part beyond 50 ms. */
export function getTotalBlockingTime(tasks: LongTask[], fromMs: number) {
  let total = 0;
  for (const t of tasks) {
    const start = Math.max(t.start, fromMs);
    const duration = t.start + t.duration - start;
    if (duration > LONG_TASK_MS) total += duration - LONG_TASK_MS;
  }
  return total;
}

/** CLS: the largest session window (gap < 1 s, span <= 5 s) of shifts without recent input. */
export function getCumulativeLayoutShift(events: TraceEvent[], window: TraceWindow) {
  const shifts: LayoutShift[] = [];
  for (const e of events) {
    if (e.name !== "LayoutShift" || typeof e.ts !== "number") continue;
    const data = eventData(e);
    if (data.had_recent_input === true) continue;
    const score = Number(data.weighted_score_delta ?? data.score ?? 0);
    if (score > 0) shifts.push({ start: (e.ts - window.originUs) / 1000, score });
  }
  shifts.sort((a, b) => a.start - b.start);

  let best: LayoutShift[] = [];
  let bestScore = 0;
  let current: LayoutShift[] = [];
  let currentScore = 0;
  for (const s of shifts) {
    const prev = current[current.length - 1];
    if (prev && (s.start - prev.start > 1000 || s.start - current[0].start > 5000)) {
      current = [];
      currentScore = 0;
    }
    current.push(s);
    currentScore += s.score;
    if (currentScore > bestScore) {
      bestScore = currentScore;
      best = current.slice();
    }
  }
  return { cls: bestScore, sessionShifts: best, count: shifts.length };
}

/** Interactions from EventTiming events, one per interactionId with its longest event. Slowest first. */
export function getInteractions(events: TraceEvent[], window: TraceWindow): Interaction[] {
  const begins = new Map<string, { ts: number; data: Record<string, unknown> }>();
  const byInteraction = new Map<number, Interaction>();
  const record = (ts: number, durationMs: number, data: Record<string, unknown>) => {
    const id = Number(data.interactionId ?? 0);
    if (!id || !(durationMs > 0)) return;
    const prev = byInteraction.get(id);
    if (!prev || durationMs > prev.duration) {
      byInteraction.set(id, {
        start: (ts - window.originUs) / 1000,
        duration: durationMs,
        type: typeof data.type === "string" ? data.type : "interaction",
      });
    }
  };
  for (const e of events) {
    if (e.name !== "EventTiming" || typeof e.ts !== "number") continue;
    const key = `${e.pid}:${e.id ?? e.id2?.local ?? e.id2?.global ?? ""}`;
    const data = eventData(e);
    if (e.ph === "b") {
      if (typeof data.duration === "number") record(e.ts, data.duration, data);
      else begins.set(key, { ts: e.ts, data });
    } else if (e.ph === "e") {
      const b = begins.get(key);
      if (b) {
        record(b.ts, (e.ts - b.ts) / 1000, b.data);
        begins.delete(key);
      }
    } else if (e.ph === "X" && e.dur) {
      record(e.ts, e.dur / 1000, data);
    }
  }
  return [...byInteraction.values()].sort((a, b) => b.duration - a.duration);
}

/** INP: the slowest interaction, ignoring one outlier for every 50 interactions. */
export function getInp(interactions: Interaction[]) {
  if (interactions.length === 0) return null;
  const sorted = interactions.map((i) => i.duration).sort((a, b) => b - a);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length / 50))];
}

function lcpElement(events: TraceEvent[]): WebVitals["lcpElement"] {
  let last: TraceEvent | undefined;
  for (const e of events) {
    if (e.name === "largestContentfulPaint::Candidate" && (!last || (e.ts ?? 0) >= (last.ts ?? 0))) last = e;
  }
  if (!last) return undefined;
  const data = eventData(last);
  return {
    type: typeof data.type === "string" ? data.type : undefined,
    url: typeof data.url === "string" && data.url ? data.url : undefined,
    size: typeof data.size === "number" ? data.size : undefined,
  };
}

function vital(key: VitalKey, value: number | null, reason?: string): Vital {
  return value === null ? { key, value, rating: null, reason } : { key, value, rating: rate(key, value) };
}

function computeLcpBreakdown(
  lcpMs: number | null,
  ttfbMs: number | null,
  el: WebVitals["lcpElement"],
  requests: NetworkRequest[]
): LcpBreakdown | undefined {
  if (lcpMs === null || lcpMs <= 0) return undefined;
  const ttfb = ttfbMs !== null ? Math.min(lcpMs, Math.max(0, ttfbMs)) : 0;
  const req = el?.url ? requests.find((r) => r.url === el.url) : undefined;
  if (req && req.startTime !== undefined) {
    const loadDelay = Math.min(Math.max(0, req.startTime - ttfb), Math.max(0, lcpMs - ttfb));
    const remainingAfterDelay = Math.max(0, lcpMs - ttfb - loadDelay);
    const loadDuration = Math.min(Math.max(0, req.duration), remainingAfterDelay);
    const renderDelay = Math.max(0, lcpMs - ttfb - loadDelay - loadDuration);
    return {
      ttfbMs: ttfb,
      loadDelayMs: loadDelay,
      loadDurationMs: loadDuration,
      renderDelayMs: renderDelay,
      kind: "image",
      url: el?.url,
    };
  }
  if (ttfbMs !== null) {
    return {
      ttfbMs: ttfb,
      loadDelayMs: 0,
      loadDurationMs: 0,
      renderDelayMs: Math.max(0, lcpMs - ttfb),
      kind: "text",
    };
  }
  return undefined;
}

/** Main-thread execution time grouped by script URL (unioned so nested calls are counted once). */
export function getScriptAttribution(
  events: TraceEvent[],
  mainThread = findMainThread(events),
  longTasks: LongTask[] = []
): ScriptAttribution[] {
  if (!mainThread) return [];
  const spansByUrl = new Map<string, [number, number][]>();
  for (const e of events) {
    if (threadKey(e) !== mainThread || typeof e.ts !== "number" || !e.dur || e.dur <= 0) continue;
    if (!e.name || (!ATTRIBUTION_NAMES.has(e.name) && !WASM_NAME.test(e.name))) continue;
    const raw = eventData(e).url ?? e.args?.url;
    const url = typeof raw === "string" && raw ? raw : undefined;
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const startMs = e.ts / 1000;
    const endMs = (e.ts + e.dur) / 1000;
    const list = spansByUrl.get(url) ?? [];
    list.push([startMs, endMs]);
    spansByUrl.set(url, list);
  }

  const longTaskCount = new Map<string, number>();
  for (const t of longTasks) {
    if (t.url) longTaskCount.set(t.url, (longTaskCount.get(t.url) ?? 0) + 1);
  }

  const out: ScriptAttribution[] = [];
  for (const [url, spans] of spansByUrl) {
    const merged = unionIntervals(spans);
    const totalMs = merged.reduce((sum, [s, e]) => sum + (e - s), 0);
    if (totalMs < 1) continue;
    let domain = "";
    try {
      domain = new URL(url).hostname;
    } catch {
      continue;
    }
    out.push({ url, domain, totalMs, longTasks: longTaskCount.get(url) ?? 0 });
  }
  return out.sort((a, b) => b.totalMs - a.totalMs);
}

/**
 * All metrics the profile can measure. `ttfbMs` comes from the main document request
 * (see lib/data-processing.ts), or null when the recording did not include it.
 */
export function computeWebVitals(
  events: TraceEvent[],
  window: TraceWindow,
  milestones: Milestone[],
  ttfbMs: number | null = null,
  networkRequests: NetworkRequest[] = []
): WebVitals {
  const fcp = milestones.find((m) => m.key === "FCP")?.ms ?? null;
  const lcp = milestones.find((m) => m.key === "LCP")?.ms ?? null;
  const mainThread = findMainThread(events);
  const longTasks = getLongTasks(events, window, mainThread);
  const { cls, sessionShifts } = getCumulativeLayoutShift(events, window);
  const interactions = getInteractions(events, window);
  const inp = getInp(interactions);
  const el = lcpElement(events);
  const noNav = "The recording did not include a page load. Reload the page while recording.";

  return {
    metrics: {
      LCP: vital("LCP", lcp, noNav),
      INP: vital("INP", inp, "No clicks, taps or key presses were recorded. Interact with the page while recording."),
      CLS: vital("CLS", fcp === null && cls === 0 ? null : cls, noNav),
      TBT: vital(
        "TBT",
        mainThread ? getTotalBlockingTime(longTasks, fcp ?? 0) : null,
        "The profile has no main-thread tasks."
      ),
      FCP: vital("FCP", fcp, noNav),
      TTFB: vital(
        "TTFB",
        ttfbMs,
        "The main document request is not in the recording. Reload the page while recording."
      ),
    },
    longTasks,
    layoutShifts: sessionShifts,
    interactions: interactions.slice(0, 10),
    lcpElement: el,
    lcpBreakdown: computeLcpBreakdown(lcp, ttfbMs, el, networkRequests),
  };
}

export function formatVital(key: VitalKey, value: number) {
  if (VITAL_THRESHOLDS[key].unit === "score") return value.toFixed(value < 0.01 && value > 0 ? 3 : 2);
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`;
}

/** Threshold label without padding: 2.5 s, 200 ms, 0.1. */
export function formatThreshold(key: VitalKey, value: number) {
  if (VITAL_THRESHOLDS[key].unit === "score") return String(value);
  return value >= 1000 ? `${value / 1000} s` : `${value} ms`;
}
