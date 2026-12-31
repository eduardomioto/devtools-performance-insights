import type {
  ComplexPerformanceData,
  DomainInfo,
  GLBFile,
  NetworkRequest,
  PartyBreakdown,
  ProfileSource,
  ProtocolInfo,
  ScriptAttribution,
  ThirdPartyOrigin,
  WasmModule,
} from "@/types/profiling-type";
import {
  buildActivityLanes,
  eventData,
  getMilestones,
  getTraceWindow,
  type TraceEvent,
  type TraceWindow,
} from "@/lib/timeline";
import { computeWebVitals, findMainThread, getScriptAttribution } from "@/lib/web-vitals";

export interface RawProfile {
  traceEvents: TraceEvent[];
  metadata: Record<string, unknown>;
}

/** Runs every extractor over a profile. Pure, so it runs the same in the worker, the sample and the tests. */
export function analyzeProfile(
  profile: RawProfile,
  source: ProfileSource = { kind: "upload" },
  onProgress?: (fraction: number) => void
): ComplexPerformanceData {
  const events = profile.traceEvents;
  const window = getTraceWindow(events);
  const categories = new Set<string>();
  for (const e of events) if (e.cat) categories.add(e.cat);
  onProgress?.(0.1);

  const { requests: networkRequests, ttfbMs } = extractNetworkRequests(events, window);
  onProgress?.(0.35);
  const wasmModules = extractWasmModules(events, networkRequests);
  const glbFiles = extractGlbFiles(events, networkRequests);
  onProgress?.(0.5);
  const milestones = getMilestones(events, window);
  const { lanes, bucketMs } = buildActivityLanes(events, networkRequests, window);
  onProgress?.(0.7);
  const vitals = computeWebVitals(events, window, milestones, ttfbMs, networkRequests);
  const mainThread = findMainThread(events);
  const scriptAttribution = getScriptAttribution(events, mainThread, vitals.longTasks);
  const partyBreakdown = computePartyBreakdown(networkRequests, scriptAttribution);
  onProgress?.(0.95);

  return {
    source,
    metadata: profile.metadata,
    categories: [...categories],
    traceEventCount: events.length,
    timeline: { ...window, lanes, bucketMs, milestones },
    vitals,
    networkRequests,
    wasmModules,
    glbFiles,
    domains: generateDomainInfoFromRealRequests(networkRequests),
    protocols: generateProtocolInfoFromRealRequests(networkRequests),
    scriptAttribution,
    partyBreakdown,
  };
}

const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** Chrome reports "h2", "h3", "http/1.1"… Normalised so charts and rules see one spelling per protocol. */
export function normalizeProtocol(raw: string | undefined): string {
  const p = (raw || "").toLowerCase();
  if (!p) return "unknown";
  if (p === "h2" || p === "http/2" || p === "http/2.0") return "http/2";
  if (p === "h3" || p.startsWith("h3-") || p === "http/3" || p === "quic" || p.startsWith("http/2+quic"))
    return "http/3";
  if (p === "http/1.1" || p === "http/1.0") return p;
  return p;
}

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "ico"]);
const FONT_EXT = new Set(["woff", "woff2", "ttf", "otf", "eot"]);
const MEDIA_EXT = new Set(["mp4", "webm", "mp3", "ogg", "wav", "m4a", "mov"]);

/** Resource type from Chrome's resourceType, the MIME type and the file extension, in that order of trust. */
export function resourceTypeOf(url: string, resourceType?: string, mimeType?: string): string {
  const ext = (url.split(/[?#]/)[0].split(".").pop() || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase();
  if (ext === "wasm" || mime.includes("wasm")) return "wasm";
  if (ext === "glb" || ext === "gltf" || mime.startsWith("model/")) return "glb";
  const rt = (resourceType || "").toLowerCase();
  if (rt === "document") return "document";
  if (rt === "script" || ext === "js" || ext === "mjs" || mime.includes("javascript")) return "script";
  if (rt === "stylesheet" || ext === "css" || mime.includes("css")) return "stylesheet";
  if (rt === "image" || IMAGE_EXT.has(ext) || mime.startsWith("image/")) return "image";
  if (rt === "font" || FONT_EXT.has(ext) || mime.startsWith("font/")) return "font";
  if (rt === "media" || MEDIA_EXT.has(ext) || mime.startsWith("video/") || mime.startsWith("audio/")) return "media";
  if (rt === "fetch" || rt === "xhr" || mime.includes("json")) return "fetch";
  if (mime.includes("html")) return "document";
  return rt || "other";
}

interface RequestDraft extends NetworkRequest {
  sendTs?: number;
  responseTs?: number;
  finishTs?: number;
  resourceType?: string;
  mimeType?: string;
  chunkBytes: number;
}

const NETWORK_EVENTS = new Set([
  "ResourceWillSendRequest",
  "ResourceSendRequest",
  "ResourceReceiveResponse",
  "ResourceReceivedData",
  "ResourceFinish",
]);

/**
 * One request per requestId, from the Resource* events. Start = first send, duration = send → finish,
 * size = the largest encoded length reported (or the sum of data chunks when that is all there is).
 * TTFB comes from the first document request: navigation start → response headers.
 */
export function extractNetworkRequests(events: TraceEvent[], window: TraceWindow) {
  const map = new Map<string, RequestDraft>();
  for (const e of events) {
    if (!e.name || !NETWORK_EVENTS.has(e.name)) continue;
    const data = eventData(e);
    const id = str(data.requestId) ?? (e.id !== undefined ? String(e.id) : undefined);
    let draft = id ? map.get(id) : undefined;
    const url = str(data.url);

    if (!draft) {
      if (!id || !url || url.startsWith("data:") || url.startsWith("blob:")) continue;
      let domain = "";
      try {
        domain = new URL(url).hostname;
      } catch {
        continue;
      }
      draft = {
        url,
        method: "GET",
        status: 0,
        protocol: "unknown",
        domain,
        size: 0,
        duration: 0,
        type: "other",
        priority: "",
        chunkBytes: 0,
      };
      map.set(id, draft);
    }

    const ts = typeof e.ts === "number" ? e.ts : undefined;
    switch (e.name) {
      case "ResourceWillSendRequest":
      case "ResourceSendRequest":
        if (ts !== undefined) draft.sendTs = Math.min(draft.sendTs ?? Infinity, ts);
        draft.method = str(data.requestMethod) ?? draft.method;
        draft.priority = str(data.priority) ?? draft.priority;
        draft.resourceType = str(data.resourceType) ?? draft.resourceType;
        draft.renderBlocking = str(data.renderBlocking) ?? draft.renderBlocking;
        break;
      case "ResourceReceiveResponse":
        if (ts !== undefined && draft.responseTs === undefined) draft.responseTs = ts;
        draft.status = num(data.statusCode) || draft.status;
        if (str(data.protocol)) draft.protocol = normalizeProtocol(str(data.protocol));
        draft.mimeType = str(data.mimeType) ?? draft.mimeType;
        draft.size = Math.max(draft.size, num(data.encodedDataLength));
        if (data.fromCache === true) draft.fromCache = true;
        if (data.fromServiceWorker === true) draft.fromServiceWorker = true;
        break;
      case "ResourceReceivedData":
        draft.chunkBytes += num(data.encodedDataLength) || num(data.dataLength);
        break;
      case "ResourceFinish":
        if (ts !== undefined) draft.finishTs = Math.max(draft.finishTs ?? 0, ts);
        draft.size = Math.max(draft.size, num(data.encodedDataLength));
        if (data.didFail === true) draft.failed = true;
        break;
    }
    if (e.dur) draft.duration = Math.max(draft.duration, e.dur / 1000);
  }

  let ttfbMs: number | null = null;
  let firstDocumentSend = Infinity;
  const requests: NetworkRequest[] = [];
  for (const d of map.values()) {
    const { sendTs, responseTs, finishTs, resourceType, mimeType, chunkBytes, ...request } = d;
    request.type = resourceTypeOf(request.url, resourceType, mimeType);
    if (request.size === 0 && !request.fromCache) request.size = chunkBytes;
    if (sendTs !== undefined && Number.isFinite(sendTs)) {
      request.startTime = Math.max(0, (sendTs - window.originUs) / 1000);
      if (finishTs !== undefined && finishTs > sendTs) {
        request.duration = Math.max(request.duration, (finishTs - sendTs) / 1000);
      }
      if (request.type === "document" && responseTs !== undefined && sendTs < firstDocumentSend) {
        firstDocumentSend = sendTs;
        ttfbMs = Math.max(0, (responseTs - window.originUs) / 1000);
      }
    }
    requests.push(request);
  }
  requests.sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0));
  return { requests, ttfbMs };
}

const WASM_EVENT = /wasm|webassembly/i;

/** WASM modules from V8's wasm events, joined with their network request for size and download time. */
export function extractWasmModules(events: TraceEvent[], requests: NetworkRequest[]): WasmModule[] {
  const byUrl = new Map(requests.filter((r) => r.type === "wasm").map((r) => [r.url, r]));
  const modules = new Map<string, WasmModule>();
  const get = (key: string, url?: string) => {
    let m = modules.get(key);
    if (!m) {
      const req = url ? byUrl.get(url) : undefined;
      m = {
        name: fileName(key),
        url,
        size: req?.size ?? 0,
        loadTime: req?.duration ?? 0,
        compileTime: 0,
        instantiateTime: 0,
        memoryUsage: 0,
      };
      modules.set(key, m);
    }
    return m;
  };

  for (const e of events) {
    const name = e.name || "";
    if (!WASM_EVENT.test(name) && !WASM_EVENT.test(e.cat || "")) continue;
    const data = eventData(e);
    const url = str(data.url) ?? str(e.args?.url);
    const key = url ?? str(data.name) ?? str(e.args?.name);
    if (!key) continue;
    const m = get(key, url);
    const ms = e.dur ? e.dur / 1000 : 0;
    const lower = name.toLowerCase();
    if (lower.includes("compile")) m.compileTime = Math.max(m.compileTime, ms);
    else if (lower.includes("instantiate")) m.instantiateTime = Math.max(m.instantiateTime, ms);
    else if (lower.includes("stream")) m.loadTime = Math.max(m.loadTime, ms);
    m.size = Math.max(m.size, num(data.size), num(e.args?.size), num(e.args?.byteLength));
    m.memoryUsage = Math.max(m.memoryUsage, num(data.memoryUsage), num(e.args?.memoryUsage));
  }

  // Downloaded .wasm files that never compiled in the recording still count as modules.
  for (const url of byUrl.keys()) if (![...modules.values()].some((m) => m.url === url)) get(url, url);
  return [...modules.values()].filter((m) => m.size > 0 || m.compileTime > 0);
}

/** GLB / glTF models: one per model request. Geometry counts only when an instrumented loader traced them. */
export function extractGlbFiles(events: TraceEvent[], requests: NetworkRequest[]): GLBFile[] {
  const files = new Map<string, GLBFile>();
  for (const r of requests) {
    if (r.type !== "glb") continue;
    files.set(r.url, {
      name: fileName(r.url),
      url: r.url,
      size: r.size,
      loadTime: r.duration,
      vertices: 0,
      textures: 0,
      materials: 0,
    });
  }
  for (const e of events) {
    const url = str(eventData(e).url) ?? str(e.args?.url);
    const file = url ? files.get(url) : undefined;
    if (!file) continue;
    const data = eventData(e);
    file.vertices = Math.max(file.vertices, num(data.vertices), num(e.args?.vertices));
    file.textures = Math.max(file.textures, num(data.textures), num(e.args?.textures));
    file.materials = Math.max(file.materials, num(data.materials), num(e.args?.materials));
  }
  return [...files.values()].filter((f) => f.size > 0);
}

function fileName(urlOrName: string) {
  const path = urlOrName.split(/[?#]/)[0];
  return path.split("/").filter(Boolean).pop() || urlOrName;
}

export function generateDomainInfoFromRealRequests(requests: NetworkRequest[]): DomainInfo[] {
  const map = new Map<string, { requests: number; size: number; time: number; protocols: Set<string> }>();
  for (const r of requests) {
    const d = map.get(r.domain) ?? { requests: 0, size: 0, time: 0, protocols: new Set<string>() };
    d.requests++;
    d.size += r.size;
    d.time += r.duration;
    d.protocols.add(r.protocol);
    map.set(r.domain, d);
  }
  return [...map.entries()].map(([domain, d]) => ({
    domain,
    requests: d.requests,
    totalSize: d.size,
    avgResponseTime: Math.round(d.time / d.requests),
    protocols: [...d.protocols],
  }));
}

const TWO_PART_TLDS = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "com.br",
  "net.br",
  "org.br",
  "gov.br",
  "com.au",
  "net.au",
  "org.au",
  "co.jp",
  "ne.jp",
  "co.nz",
  "co.in",
  "com.mx",
  "com.ar",
  "com.sg",
  "com.hk",
  "com.tw",
  "co.kr",
]);

/** Registrable base domain heuristic ("cdn.shop.example.com" → "example.com", "app.site.com.br" → "site.com.br"). */
export function baseDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/\.$/, "");
  if (!clean || clean === "localhost" || /^[\d.:[\]]+$/.test(clean)) return clean;
  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = parts.slice(-2).join(".");
  if (TWO_PART_TLDS.has(lastTwo) && parts.length >= 3) return parts.slice(-3).join(".");
  return lastTwo;
}

/** Split requests, transferred bytes and main-thread script CPU into first-party vs third-party. */
export function computePartyBreakdown(
  requests: NetworkRequest[],
  scriptAttribution: ScriptAttribution[]
): PartyBreakdown {
  const doc = requests.find((r) => r.type === "document");
  const primaryHost = doc?.domain ?? requests[0]?.domain ?? null;
  const primaryDomain = primaryHost ? baseDomain(primaryHost) : null;

  const firstDomains = new Set<string>();
  const thirdMap = new Map<string, ThirdPartyOrigin>();
  const firstParty = { requests: 0, bytes: 0, cpuMs: 0, domains: 0 };
  const thirdParty = { requests: 0, bytes: 0, cpuMs: 0, domains: 0 };

  const isFirst = (domain: string) => primaryDomain !== null && baseDomain(domain) === primaryDomain;

  for (const r of requests) {
    if (isFirst(r.domain)) {
      firstParty.requests += 1;
      firstParty.bytes += r.size;
      firstDomains.add(r.domain);
    } else {
      thirdParty.requests += 1;
      thirdParty.bytes += r.size;
      const entry = thirdMap.get(r.domain) ?? { domain: r.domain, requests: 0, bytes: 0, cpuMs: 0 };
      entry.requests += 1;
      entry.bytes += r.size;
      thirdMap.set(r.domain, entry);
    }
  }

  for (const s of scriptAttribution) {
    if (isFirst(s.domain)) {
      firstParty.cpuMs += s.totalMs;
    } else {
      thirdParty.cpuMs += s.totalMs;
      const entry = thirdMap.get(s.domain) ?? { domain: s.domain, requests: 0, bytes: 0, cpuMs: 0 };
      entry.cpuMs += s.totalMs;
      thirdMap.set(s.domain, entry);
    }
  }

  firstParty.domains = firstDomains.size;
  thirdParty.domains = thirdMap.size;
  const topThirdParties = [...thirdMap.values()].sort(
    (a, b) => b.cpuMs - a.cpuMs || b.bytes - a.bytes || b.requests - a.requests
  );

  return { primaryDomain, firstParty, thirdParty, topThirdParties };
}

export function generateProtocolInfoFromRealRequests(requests: NetworkRequest[]): ProtocolInfo[] {
  const map = new Map<string, { requests: number; size: number; time: number; domains: Set<string> }>();
  for (const r of requests) {
    const p = map.get(r.protocol) ?? { requests: 0, size: 0, time: 0, domains: new Set<string>() };
    p.requests++;
    p.size += r.size;
    p.time += r.duration;
    p.domains.add(r.domain);
    map.set(r.protocol, p);
  }
  return [...map.entries()].map(([protocol, p]) => ({
    protocol,
    requests: p.requests,
    totalSize: p.size,
    avgLatency: Math.round(p.time / p.requests),
    domains: [...p.domains],
  }));
}
