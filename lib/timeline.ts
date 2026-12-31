import type { NetworkRequest } from "@/types/profiling-type";

/** Trace event as exported by Chrome DevTools (only the fields we read). Times are in microseconds. */
export interface TraceEvent {
  name?: string;
  cat?: string;
  ph?: string;
  ts?: number;
  dur?: number;
  pid?: number;
  tid?: number;
  id?: string | number;
  id2?: { local?: string; global?: string };
  args?: Record<string, unknown>;
}

/** `args.data` of a trace event, or an empty object. */
export function eventData(e: TraceEvent): Record<string, unknown> {
  const data = e.args?.data;
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

export interface TraceWindow {
  /** Trace time (µs) that maps to 0 ms on every chart. */
  originUs: number;
  /** Length of the recording in ms. */
  durationMs: number;
}

/** Find the main frame ID from Chrome's TracingStartedInBrowser metadata, when present. */
function findMainFrameId(events: TraceEvent[]): string | null {
  for (const e of events) {
    if (e.name !== "TracingStartedInBrowser") continue;
    const frames = eventData(e).frames;
    if (!Array.isArray(frames)) continue;
    for (const f of frames) {
      if (f && typeof f === "object" && !("parent" in f)) {
        const frame = (f as Record<string, unknown>).frame;
        if (typeof frame === "string" && frame) return frame;
      }
    }
  }
  return null;
}

/**
 * Origin = main-frame navigationStart when present (skipping iframe navigations when possible),
 * otherwise the first navigationStart or the first real (non-metadata) event.
 */
export function getTraceWindow(events: TraceEvent[]): TraceWindow {
  const mainFrameId = findMainFrameId(events);
  let mainNav: number | undefined;
  let mainHttpNav: number | undefined;
  let anyNav: number | undefined;
  let min = Infinity;
  let max = -Infinity;

  for (const e of events) {
    if (typeof e.ts !== "number" || e.ph === "M") continue;
    if (e.name === "navigationStart") {
      if (anyNav === undefined) anyNav = e.ts;
      const data = eventData(e);
      const frame = typeof e.args?.frame === "string" ? e.args.frame : typeof data.frame === "string" ? data.frame : "";
      const isMain =
        data.isLoadingMainFrame === true ||
        data.isMainFrame === true ||
        (mainFrameId !== null && frame === mainFrameId);
      if (isMain) {
        if (mainNav === undefined) mainNav = e.ts;
        const url = typeof data.documentLoaderURL === "string" ? data.documentLoaderURL : "";
        if (mainHttpNav === undefined && /^https?:\/\//i.test(url)) mainHttpNav = e.ts;
      }
    }
    if (e.ts > 0) min = Math.min(min, e.ts);
    max = Math.max(max, e.ts + (e.dur || 0));
  }
  if (!Number.isFinite(max)) return { originUs: 0, durationMs: 0 };
  if (!Number.isFinite(min)) min = 0;
  const originUs = mainHttpNav ?? mainNav ?? anyNav ?? min;
  return { originUs, durationMs: Math.max(0, (max - originUs) / 1000) };
}

export interface Milestone {
  key: "FCP" | "LCP" | "DCL" | "Load";
  label: string;
  ms: number;
}

const MILESTONE_NAMES: Record<string, Milestone["key"]> = {
  firstContentfulPaint: "FCP",
  largestContentfulPaint: "LCP",
  "largestContentfulPaint::Candidate": "LCP",
  domContentLoadedEventEnd: "DCL",
  MarkDOMContent: "DCL",
  loadEventEnd: "Load",
  MarkLoad: "Load",
};

const MILESTONE_LABELS: Record<Milestone["key"], string> = {
  FCP: "First Contentful Paint",
  LCP: "Largest Contentful Paint",
  DCL: "DOMContentLoaded",
  Load: "Load event",
};

/** Page milestones found in the trace. LCP keeps the last candidate, the others the first occurrence. */
export function getMilestones(events: TraceEvent[], window: TraceWindow): Milestone[] {
  const found = new Map<Milestone["key"], number>();
  for (const e of events) {
    const key = e.name ? MILESTONE_NAMES[e.name] : undefined;
    if (!key || typeof e.ts !== "number") continue;
    const ms = (e.ts - window.originUs) / 1000;
    if (ms < 0) continue;
    if (key === "LCP" || !found.has(key)) found.set(key, ms);
  }
  return (["FCP", "DCL", "LCP", "Load"] as const)
    .filter((k) => found.has(k))
    .map((k) => ({ key: k, label: MILESTONE_LABELS[k], ms: found.get(k)! }));
}

export type LaneKey = "scripting" | "rendering" | "gc" | "wasm" | "gpu" | "network";

export interface Lane {
  key: LaneKey;
  label: string;
  /** Label for narrow screens. */
  shortLabel: string;
  /** What a cell's value means, for the tooltip and the table. */
  unit: "busy" | "inflight";
  /** Per bucket: busy fraction 0..1 ("busy"), or requests in flight ("inflight"). */
  values: number[];
  /** Total busy time in ms (busy lanes) or number of requests (network). */
  total: number;
  peak: number;
}

const isWasm = (name: string, cat: string) => /wasm|webassembly/i.test(name) || /wasm/i.test(cat);
const isGpu = (name: string, cat: string) =>
  /webgl|\bgpu\b|GPUTask|drawArrays|drawElements/i.test(name) || /gpu/i.test(cat);
const isGc = (name: string, cat: string) =>
  /\bGC\b|MinorGC|MajorGC|GCEvent|V8\.GC|BlinkGC/i.test(name) || /\bgc\b/i.test(cat);
const isRendering = (name: string) =>
  /^(Layout|UpdateLayoutTree|RecalculateStyles|Paint|PrePaint|CompositeLayers|Layerize|RasterTask|UpdateLayer|Commit|ParseAuthorStyleSheet)$/.test(
    name
  );
const isScripting = (name: string, cat: string) =>
  /^(EvaluateScript|FunctionCall|TimerFire|EventDispatch|RunMicrotasks|v8\.compile|v8\.run|v8\.callFunction|v8\.execute|CompileScript|ParseHTML|XHRReadyStateChange)$/.test(
    name
  ) ||
  (/v8\.execute/.test(cat) && !isWasm(name, cat));

function classify(e: TraceEvent): LaneKey | null {
  const name = e.name || "";
  const cat = e.cat || "";
  if (isWasm(name, cat)) return "wasm";
  if (isGpu(name, cat)) return "gpu";
  if (isGc(name, cat)) return "gc";
  if (isRendering(name)) return "rendering";
  if (isScripting(name, cat)) return "scripting";
  return null;
}

const LANE_META: { key: LaneKey; label: string; shortLabel: string; unit: Lane["unit"] }[] = [
  { key: "network", label: "Network", shortLabel: "Network", unit: "inflight" },
  { key: "scripting", label: "Scripting", shortLabel: "Scripting", unit: "busy" },
  { key: "rendering", label: "Rendering & paint", shortLabel: "Rendering", unit: "busy" },
  { key: "gc", label: "Garbage collection", shortLabel: "GC", unit: "busy" },
  { key: "wasm", label: "WebAssembly", shortLabel: "WASM", unit: "busy" },
  { key: "gpu", label: "GPU & WebGL", shortLabel: "GPU", unit: "busy" },
];

/** Merge overlapping [start, end) intervals so nested events are not counted twice. */
export function unionIntervals(intervals: [number, number][]): [number, number][] {
  if (intervals.length === 0) return [];
  intervals.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [intervals[0].slice() as [number, number]];
  for (let i = 1; i < intervals.length; i++) {
    const last = out[out.length - 1];
    const [s, e] = intervals[i];
    if (s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}

/**
 * Activity lanes for the timeline: each lane is split into `buckets` equal time slices.
 * Busy lanes hold the fraction of the slice covered by matching events (0..1, nested events counted once).
 * The network lane holds the average number of requests in flight during the slice.
 */
export function buildActivityLanes(
  events: TraceEvent[],
  requests: NetworkRequest[],
  window: TraceWindow,
  buckets = 160
): { lanes: Lane[]; bucketMs: number } {
  let durationMs = Math.max(window.durationMs, 1);
  for (const r of requests) durationMs = Math.max(durationMs, (r.startTime ?? 0) + r.duration);
  const bucketMs = durationMs / buckets;

  const spans: Record<LaneKey, [number, number][]> = {
    network: [],
    scripting: [],
    rendering: [],
    gc: [],
    wasm: [],
    gpu: [],
  };
  for (const e of events) {
    if (typeof e.ts !== "number" || !e.dur || e.dur <= 0 || e.ph === "M") continue;
    const lane = classify(e);
    if (!lane) continue;
    const start = (e.ts - window.originUs) / 1000;
    spans[lane].push([start, start + e.dur / 1000]);
  }
  for (const r of requests) {
    if (typeof r.startTime !== "number") continue;
    spans.network.push([r.startTime, r.startTime + Math.max(r.duration, 0)]);
  }

  const lanes = LANE_META.map(({ key, label, shortLabel, unit }) => {
    const values = new Array<number>(buckets).fill(0);
    const list = unit === "busy" ? unionIntervals(spans[key]) : spans[key];
    let total = 0;
    for (const [s, e] of list) {
      total += e - s;
      const first = Math.max(0, Math.floor(s / bucketMs));
      const last = Math.min(buckets - 1, Math.floor(e / bucketMs));
      for (let b = first; b <= last; b++) {
        const bStart = b * bucketMs;
        const overlap = Math.min(e, bStart + bucketMs) - Math.max(s, bStart);
        if (overlap > 0) values[b] += overlap / bucketMs;
      }
    }
    if (unit === "busy") for (let b = 0; b < buckets; b++) values[b] = Math.min(1, values[b]);
    return {
      key,
      label,
      shortLabel,
      unit,
      values,
      total: unit === "busy" ? total : list.length,
      peak: values.reduce((m, v) => Math.max(m, v), 0),
    };
  });

  return { lanes, bucketMs };
}
