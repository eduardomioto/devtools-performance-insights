import { diagnose, type Issue, type Severity } from "@/lib/diagnostics";
import { getPerformanceScore, getScoreBand, getScoreBreakdown, isFailed } from "@/lib/performance-utils";
import {
  profileLabel,
  type ChangeDirection,
  type PersistingIssue,
  type ProfileComparison,
  type TotalComparison,
  type VitalComparison,
} from "@/lib/compare";
import { rate, VITAL_ORDER, VITAL_THRESHOLDS, type Vital, type VitalKey, type WebVitals } from "@/lib/web-vitals";
import type { ComplexPerformanceData } from "@/types/profiling-type";

export const SHARE_PREFIX_COMPRESSED = "r1z=";
export const SHARE_PREFIX_PLAIN = "r1u=";
export const COMPARE_PREFIX_COMPRESSED = "c1z=";
export const COMPARE_PREFIX_PLAIN = "c1u=";

const MAX_HASH_LENGTH = 16_000;
const MAX_DECOMPRESSED_BYTES = 64 * 1024;
const VALID_SEVERITIES = new Set<Severity>(["critical", "warning", "info"]);
const VALID_UNITS = new Set<TotalComparison["unit"]>(["count", "bytes", "ms"]);
const VALID_BETTER = new Set<TotalComparison["better"]>(["lower", "neutral"]);

export interface SharedPenalty {
  label: string;
  points: number;
  max: number;
}

export interface SharedIssue {
  id: string;
  severity: Severity;
  category: string;
  title: string;
  summary: string;
  article?: string;
}

export interface SharedPassed {
  title: string;
  detail: string;
}

export interface SharedReport {
  v: 1;
  name: string;
  recordedMs: number;
  score: number;
  penalties: SharedPenalty[];
  vitals: Record<VitalKey, number | null>;
  stats: {
    requests: number;
    slowRequests: number;
    failedRequests: number;
    transferredBytes: number;
    domains: number;
    protocols: number;
    wasmModules: number;
    wasmCompileMs: number;
    glbFiles: number;
    glbBytes: number;
    traceEvents: number;
  };
  counts: { critical: number; warning: number; info: number };
  issues: SharedIssue[];
  passed: SharedPassed[];
}

function clampString(value: unknown, max: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

function finiteNumber(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

/** Build a compact, privacy-safe snapshot of an analysed profile (no raw trace events or request tables). */
export function buildSharedReport(data: ComplexPerformanceData): SharedReport {
  const diagnosis = diagnose(data);
  const penalties = getScoreBreakdown(data)
    .slice(0, 12)
    .map((p) => ({ label: clampString(p.label, 120), points: p.points, max: p.max }));

  const vitals = Object.fromEntries(
    VITAL_ORDER.map((key) => {
      const val = data.vitals.metrics[key].value;
      if (val === null) return [key, null];
      const rounded = key === "CLS" ? Math.round(val * 1000) / 1000 : Math.round(val);
      return [key, rounded];
    })
  ) as Record<VitalKey, number | null>;

  const transferredBytes = Math.round(data.networkRequests.reduce((s, r) => s + r.size, 0));
  const slowRequests = data.networkRequests.filter((r) => r.duration > 1000).length;
  const failedRequests = data.networkRequests.filter(isFailed).length;
  const wasmCompileMs = Math.round(data.wasmModules.reduce((s, m) => s + m.compileTime, 0));
  const glbBytes = Math.round(data.glbFiles.reduce((s, f) => s + f.size, 0));

  return {
    v: 1,
    name: clampString(profileLabel(data), 80, "Profile"),
    recordedMs: Math.round(Math.max(0, data.timeline.durationMs)),
    score: getPerformanceScore(data),
    penalties,
    vitals,
    stats: {
      requests: data.networkRequests.length,
      slowRequests,
      failedRequests,
      transferredBytes,
      domains: data.domains.length,
      protocols: data.protocols.length,
      wasmModules: data.wasmModules.length,
      wasmCompileMs,
      glbFiles: data.glbFiles.length,
      glbBytes,
      traceEvents: data.traceEventCount,
    },
    counts: diagnosis.counts,
    issues: diagnosis.issues.slice(0, 15).map((i) => ({
      id: clampString(i.id, 64),
      severity: i.severity,
      category: clampString(i.category, 40),
      title: clampString(i.title, 140),
      summary: clampString(i.summary, 280),
      ...(i.article ? { article: clampString(i.article, 80) } : {}),
    })),
    passed: diagnosis.passed.slice(0, 12).map((p) => ({
      title: clampString(p.title, 80),
      detail: clampString(p.detail, 120),
    })),
  };
}

/** Reconstruct WebVitals metrics structure so the shared view can reuse WebVitalsPanel. */
export function sharedReportToWebVitals(report: SharedReport): WebVitals {
  const metrics = Object.fromEntries(
    VITAL_ORDER.map((key): [VitalKey, Vital] => {
      const value = report.vitals[key];
      if (value === null) {
        return [key, { key, value: null, rating: null, reason: "Not measured in the shared recording." }];
      }
      return [key, { key, value, rating: rate(key, value) }];
    })
  ) as Record<VitalKey, Vital>;

  return { metrics, longTasks: [], layoutShifts: [], interactions: [] };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function deflateBytes(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    }).pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function inflateBytes(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    }).pipeThrough(new DecompressionStream("deflate-raw"));
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  } catch {
    return null;
  }
}

function validateSharedReport(raw: unknown): SharedReport | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;

  const score = finiteNumber(obj.score, 0, 100);
  const recordedMs = finiteNumber(obj.recordedMs, 0, 1e9);
  if (score === null || recordedMs === null) return null;

  const rawVitals = obj.vitals as Record<string, unknown> | undefined;
  if (!rawVitals || typeof rawVitals !== "object") return null;
  const vitals = {} as Record<VitalKey, number | null>;
  for (const key of VITAL_ORDER) {
    const v = rawVitals[key];
    if (v === null || v === undefined) {
      vitals[key] = null;
    } else {
      const n = finiteNumber(v, 0, 1e8);
      if (n === null) return null;
      vitals[key] = n;
    }
  }

  const rawStats = obj.stats as Record<string, unknown> | undefined;
  if (!rawStats || typeof rawStats !== "object") return null;
  const requests = finiteNumber(rawStats.requests, 0);
  const slowRequests = finiteNumber(rawStats.slowRequests, 0);
  const failedRequests = finiteNumber(rawStats.failedRequests, 0);
  const transferredBytes = finiteNumber(rawStats.transferredBytes, 0);
  const domains = finiteNumber(rawStats.domains, 0);
  const protocols = finiteNumber(rawStats.protocols, 0);
  const wasmModules = finiteNumber(rawStats.wasmModules, 0);
  const wasmCompileMs = finiteNumber(rawStats.wasmCompileMs, 0);
  const glbFiles = finiteNumber(rawStats.glbFiles, 0);
  const glbBytes = finiteNumber(rawStats.glbBytes, 0);
  const traceEvents = finiteNumber(rawStats.traceEvents, 0);
  if (
    requests === null ||
    slowRequests === null ||
    failedRequests === null ||
    transferredBytes === null ||
    domains === null ||
    protocols === null ||
    wasmModules === null ||
    wasmCompileMs === null ||
    glbFiles === null ||
    glbBytes === null ||
    traceEvents === null
  ) {
    return null;
  }

  const rawCounts = obj.counts as Record<string, unknown> | undefined;
  const critical = finiteNumber(rawCounts?.critical, 0, 1000);
  const warning = finiteNumber(rawCounts?.warning, 0, 1000);
  const info = finiteNumber(rawCounts?.info, 0, 1000);
  if (critical === null || warning === null || info === null) return null;

  const penalties: SharedPenalty[] = [];
  if (Array.isArray(obj.penalties)) {
    for (const item of obj.penalties.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const p = item as Record<string, unknown>;
      const points = finiteNumber(p.points, 0, 100);
      const max = finiteNumber(p.max, 1, 100);
      const label = clampString(p.label, 120);
      if (label && points !== null && max !== null) penalties.push({ label, points, max });
    }
  }

  const issues: SharedIssue[] = [];
  if (Array.isArray(obj.issues)) {
    for (const item of obj.issues.slice(0, 15)) {
      if (!item || typeof item !== "object") continue;
      const it = item as Record<string, unknown>;
      const severity = it.severity as Severity;
      if (!VALID_SEVERITIES.has(severity)) continue;
      const id = clampString(it.id, 64);
      const category = clampString(it.category, 40);
      const title = clampString(it.title, 140);
      const summary = clampString(it.summary, 280);
      const article = clampString(it.article, 80);
      if (id && title) {
        issues.push({
          id,
          severity,
          category: category || "General",
          title,
          summary,
          ...(article && /^[a-z0-9-]+$/.test(article) ? { article } : {}),
        });
      }
    }
  }

  const passed: SharedPassed[] = [];
  if (Array.isArray(obj.passed)) {
    for (const item of obj.passed.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const p = item as Record<string, unknown>;
      const title = clampString(p.title, 80);
      const detail = clampString(p.detail, 120);
      if (title) passed.push({ title, detail });
    }
  }

  return {
    v: 1,
    name: clampString(obj.name, 80, "Shared profile"),
    recordedMs,
    score: Math.round(score),
    penalties,
    vitals,
    stats: {
      requests,
      slowRequests,
      failedRequests,
      transferredBytes,
      domains,
      protocols,
      wasmModules,
      wasmCompileMs,
      glbFiles,
      glbBytes,
      traceEvents,
    },
    counts: { critical, warning, info },
    issues,
    passed,
  };
}

export function isSharedReportHash(hash: string): boolean {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  return clean.startsWith(SHARE_PREFIX_COMPRESSED) || clean.startsWith(SHARE_PREFIX_PLAIN);
}

export function isSharedComparisonHash(hash: string): boolean {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  return clean.startsWith(COMPARE_PREFIX_COMPRESSED) || clean.startsWith(COMPARE_PREFIX_PLAIN);
}

export function isSharedHash(hash: string): boolean {
  return isSharedReportHash(hash) || isSharedComparisonHash(hash);
}

/** Encode a shared report into a URL hash fragment ("#r1z=..." or "#r1u=..."). */
export async function encodeSharedReport(report: SharedReport): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(report));
  const compressed = await deflateBytes(bytes);
  if (compressed && compressed.byteLength < bytes.byteLength) {
    return `#${SHARE_PREFIX_COMPRESSED}${toBase64Url(compressed)}`;
  }
  return `#${SHARE_PREFIX_PLAIN}${toBase64Url(bytes)}`;
}

/** Decode and strictly validate a shared report from a URL hash fragment. */
export async function decodeSharedReport(hash: string): Promise<SharedReport | null> {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!clean || clean.length > MAX_HASH_LENGTH) return null;

  let jsonBytes: Uint8Array | null = null;
  if (clean.startsWith(SHARE_PREFIX_COMPRESSED)) {
    const raw = fromBase64Url(clean.slice(SHARE_PREFIX_COMPRESSED.length));
    if (!raw) return null;
    jsonBytes = await inflateBytes(raw);
  } else if (clean.startsWith(SHARE_PREFIX_PLAIN)) {
    const raw = fromBase64Url(clean.slice(SHARE_PREFIX_PLAIN.length));
    if (!raw || raw.byteLength > MAX_DECOMPRESSED_BYTES) return null;
    jsonBytes = raw;
  } else {
    return null;
  }

  if (!jsonBytes) return null;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(jsonBytes));
    return validateSharedReport(parsed);
  } catch {
    return null;
  }
}

/** Build a full shareable URL for the current profile without sending any data to a server. */
export async function buildShareUrl(data: ComplexPerformanceData, baseUrl: string): Promise<string> {
  const hash = await encodeSharedReport(buildSharedReport(data));
  const base = baseUrl.split("#")[0];
  return `${base}${hash}`;
}

/* ----------------------------------------------------------- Shared comparison */

export interface SharedComparisonIssue {
  id: string;
  severity: Severity;
  title: string;
}

export interface SharedComparisonPersisting {
  id: string;
  beforeSeverity: Severity;
  afterSeverity: Severity;
  beforeTitle: string;
  afterTitle: string;
}

export interface SharedComparisonTotal {
  id: string;
  label: string;
  before: number;
  after: number;
  unit: TotalComparison["unit"];
  better: TotalComparison["better"];
}

export interface SharedComparison {
  v: 1;
  beforeLabel: string;
  afterLabel: string;
  beforeScore: number;
  afterScore: number;
  vitals: Record<VitalKey, [number | null, number | null]>;
  totals: SharedComparisonTotal[];
  resolved: SharedComparisonIssue[];
  introduced: SharedComparisonIssue[];
  persisting: SharedComparisonPersisting[];
}

export function buildSharedComparison(cmp: ProfileComparison): SharedComparison {
  const roundVital = (key: VitalKey, val: number | null) =>
    val === null ? null : key === "CLS" ? Math.round(val * 1000) / 1000 : Math.round(val);

  const vitals = Object.fromEntries(
    VITAL_ORDER.map((key) => {
      const row = cmp.vitals.find((v) => v.key === key);
      return [key, [roundVital(key, row?.before.value ?? null), roundVital(key, row?.after.value ?? null)]];
    })
  ) as Record<VitalKey, [number | null, number | null]>;

  return {
    v: 1,
    beforeLabel: clampString(cmp.beforeLabel, 80, "Before"),
    afterLabel: clampString(cmp.afterLabel, 80, "After"),
    beforeScore: cmp.score.before,
    afterScore: cmp.score.after,
    vitals,
    totals: cmp.totals.slice(0, 10).map((t) => ({
      id: clampString(t.id, 32),
      label: clampString(t.label, 48),
      before: Math.round(t.before),
      after: Math.round(t.after),
      unit: t.unit,
      better: t.better,
    })),
    resolved: cmp.issues.resolved.slice(0, 12).map((i) => ({
      id: clampString(i.id, 64),
      severity: i.severity,
      title: clampString(i.title, 140),
    })),
    introduced: cmp.issues.introduced.slice(0, 12).map((i) => ({
      id: clampString(i.id, 64),
      severity: i.severity,
      title: clampString(i.title, 140),
    })),
    persisting: cmp.issues.persisting.slice(0, 12).map((i) => ({
      id: clampString(i.id, 64),
      beforeSeverity: i.beforeSeverity,
      afterSeverity: i.afterSeverity,
      beforeTitle: clampString(i.beforeTitle, 140),
      afterTitle: clampString(i.afterTitle, 140),
    })),
  };
}

function validateSharedComparison(raw: unknown): SharedComparison | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;

  const beforeScore = finiteNumber(obj.beforeScore, 0, 100);
  const afterScore = finiteNumber(obj.afterScore, 0, 100);
  if (beforeScore === null || afterScore === null) return null;

  const rawVitals = obj.vitals as Record<string, unknown> | undefined;
  if (!rawVitals || typeof rawVitals !== "object") return null;
  const vitals = {} as Record<VitalKey, [number | null, number | null]>;
  for (const key of VITAL_ORDER) {
    const pair = rawVitals[key];
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const b = pair[0] === null ? null : finiteNumber(pair[0], 0, 1e8);
    const a = pair[1] === null ? null : finiteNumber(pair[1], 0, 1e8);
    if ((pair[0] !== null && b === null) || (pair[1] !== null && a === null)) return null;
    vitals[key] = [b, a];
  }

  const totals: SharedComparisonTotal[] = [];
  if (Array.isArray(obj.totals)) {
    for (const item of obj.totals.slice(0, 10)) {
      if (!item || typeof item !== "object") continue;
      const t = item as Record<string, unknown>;
      const before = finiteNumber(t.before, 0, 1e12);
      const after = finiteNumber(t.after, 0, 1e12);
      const unit = t.unit as TotalComparison["unit"];
      const better = t.better as TotalComparison["better"];
      const id = clampString(t.id, 32);
      const label = clampString(t.label, 48);
      if (id && label && before !== null && after !== null && VALID_UNITS.has(unit) && VALID_BETTER.has(better)) {
        totals.push({ id, label, before, after, unit, better });
      }
    }
  }

  const parseIssueList = (list: unknown): SharedComparisonIssue[] => {
    if (!Array.isArray(list)) return [];
    const out: SharedComparisonIssue[] = [];
    for (const item of list.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const it = item as Record<string, unknown>;
      const severity = it.severity as Severity;
      const id = clampString(it.id, 64);
      const title = clampString(it.title, 140);
      if (id && title && VALID_SEVERITIES.has(severity)) out.push({ id, severity, title });
    }
    return out;
  };

  const persisting: SharedComparisonPersisting[] = [];
  if (Array.isArray(obj.persisting)) {
    for (const item of obj.persisting.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const it = item as Record<string, unknown>;
      const beforeSeverity = it.beforeSeverity as Severity;
      const afterSeverity = it.afterSeverity as Severity;
      const id = clampString(it.id, 64);
      const beforeTitle = clampString(it.beforeTitle, 140);
      const afterTitle = clampString(it.afterTitle, 140);
      if (
        id &&
        beforeTitle &&
        afterTitle &&
        VALID_SEVERITIES.has(beforeSeverity) &&
        VALID_SEVERITIES.has(afterSeverity)
      ) {
        persisting.push({ id, beforeSeverity, afterSeverity, beforeTitle, afterTitle });
      }
    }
  }

  return {
    v: 1,
    beforeLabel: clampString(obj.beforeLabel, 80, "Before"),
    afterLabel: clampString(obj.afterLabel, 80, "After"),
    beforeScore: Math.round(beforeScore),
    afterScore: Math.round(afterScore),
    vitals,
    totals,
    resolved: parseIssueList(obj.resolved),
    introduced: parseIssueList(obj.introduced),
    persisting,
  };
}

/** Rehydrate a validated SharedComparison into a ProfileComparison so ComparePanel renders it directly. */
export function sharedComparisonToProfileComparison(sc: SharedComparison): ProfileComparison {
  const scoreDelta = sc.afterScore - sc.beforeScore;
  const rank: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  const pct = (b: number, a: number) => (b === 0 ? null : ((a - b) / Math.abs(b)) * 100);
  const dirLower = (delta: number, eps: number): Exclude<ChangeDirection, "unavailable"> =>
    Math.abs(delta) <= eps ? "unchanged" : delta < 0 ? "improved" : "regressed";

  const vitals: VitalComparison[] = VITAL_ORDER.map((key) => {
    const [bv, av] = sc.vitals[key];
    const before: Vital = bv === null ? { key, value: null, rating: null } : { key, value: bv, rating: rate(key, bv) };
    const after: Vital = av === null ? { key, value: null, rating: null } : { key, value: av, rating: rate(key, av) };
    if (bv === null || av === null) {
      return { key, before, after, delta: null, percent: null, direction: "unavailable" };
    }
    const delta = av - bv;
    const eps = VITAL_THRESHOLDS[key].unit === "score" ? 0.004 : 0.5;
    return { key, before, after, delta, percent: pct(bv, av), direction: dirLower(delta, eps) };
  });

  const totals: TotalComparison[] = sc.totals.map((t) => {
    const delta = t.after - t.before;
    const eps = t.unit === "ms" ? 0.5 : 0;
    const direction =
      t.better === "neutral" ? (Math.abs(delta) <= eps ? "unchanged" : "unavailable") : dirLower(delta, eps);
    return { ...t, delta, percent: pct(t.before, t.after), direction };
  });

  const stubIssue = (i: SharedComparisonIssue): Issue => ({
    id: i.id,
    severity: i.severity,
    category: "Network",
    title: i.title,
    summary: "",
    fix: { title: "", steps: [] },
  });

  const persisting: PersistingIssue[] = sc.persisting.map((p) => {
    const diff = rank[p.afterSeverity] - rank[p.beforeSeverity];
    return {
      ...p,
      category: "Network",
      severityChange: diff > 0 ? "improved" : diff < 0 ? "regressed" : "unchanged",
    };
  });

  return {
    beforeLabel: sc.beforeLabel,
    afterLabel: sc.afterLabel,
    score: {
      before: sc.beforeScore,
      after: sc.afterScore,
      delta: scoreDelta,
      beforeBand: getScoreBand(sc.beforeScore),
      afterBand: getScoreBand(sc.afterScore),
      direction: scoreDelta > 0 ? "improved" : scoreDelta < 0 ? "regressed" : "unchanged",
    },
    vitals,
    totals,
    issues: {
      resolved: sc.resolved.map(stubIssue),
      introduced: sc.introduced.map(stubIssue),
      persisting,
    },
  };
}

export async function encodeSharedComparison(sc: SharedComparison): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(sc));
  const compressed = await deflateBytes(bytes);
  if (compressed && compressed.byteLength < bytes.byteLength) {
    return `#${COMPARE_PREFIX_COMPRESSED}${toBase64Url(compressed)}`;
  }
  return `#${COMPARE_PREFIX_PLAIN}${toBase64Url(bytes)}`;
}

export async function decodeSharedComparison(hash: string): Promise<SharedComparison | null> {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!clean || clean.length > MAX_HASH_LENGTH) return null;

  let jsonBytes: Uint8Array | null = null;
  if (clean.startsWith(COMPARE_PREFIX_COMPRESSED)) {
    const raw = fromBase64Url(clean.slice(COMPARE_PREFIX_COMPRESSED.length));
    if (!raw) return null;
    jsonBytes = await inflateBytes(raw);
  } else if (clean.startsWith(COMPARE_PREFIX_PLAIN)) {
    const raw = fromBase64Url(clean.slice(COMPARE_PREFIX_PLAIN.length));
    if (!raw || raw.byteLength > MAX_DECOMPRESSED_BYTES) return null;
    jsonBytes = raw;
  } else {
    return null;
  }

  if (!jsonBytes) return null;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(jsonBytes));
    return validateSharedComparison(parsed);
  } catch {
    return null;
  }
}

export async function buildCompareShareUrl(cmp: ProfileComparison, baseUrl: string): Promise<string> {
  const hash = await encodeSharedComparison(buildSharedComparison(cmp));
  const base = baseUrl.split("#")[0];
  return `${base}${hash}`;
}
