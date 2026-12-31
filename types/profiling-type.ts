import type { Lane, Milestone, TraceWindow } from "@/lib/timeline";
import type { WebVitals } from "@/lib/web-vitals";

/** Everything the dashboard shows, computed once from a profile (in a Web Worker for uploads). */
export interface ComplexPerformanceData {
  source: ProfileSource;
  metadata: Record<string, unknown>;
  categories: string[];
  traceEventCount: number;
  timeline: TimelineData;
  vitals: WebVitals;
  networkRequests: NetworkRequest[];
  wasmModules: WasmModule[];
  glbFiles: GLBFile[];
  domains: DomainInfo[];
  protocols: ProtocolInfo[];
  scriptAttribution: ScriptAttribution[];
  partyBreakdown: PartyBreakdown;
}

export interface ProfileSource {
  kind: "upload" | "sample";
  fileName?: string;
  /** Size of the file as uploaded (compressed when it was .gz), in bytes. */
  fileSize?: number;
}

export interface TimelineData extends TraceWindow {
  lanes: Lane[];
  bucketMs: number;
  milestones: Milestone[];
}

export interface NetworkRequest {
  url: string;
  method: string;
  status: number;
  protocol: string;
  domain: string;
  size: number;
  duration: number;
  type: string;
  priority: string;
  /** Start of the request in ms from the start of the recording, when the profile has it. */
  startTime?: number;
  /** The request failed (network error, blocked, cancelled). */
  failed?: boolean;
  /** Chrome's render-blocking status, e.g. "blocking", when the profile has it. */
  renderBlocking?: string;
  /** Response served from the browser HTTP/memory cache. */
  fromCache?: boolean;
  /** Response intercepted and served by a Service Worker. */
  fromServiceWorker?: boolean;
}

export interface ScriptAttribution {
  url: string;
  domain: string;
  /** Unioned main-thread execution time (ms) attributed to this script. */
  totalMs: number;
  /** Number of long tasks (> 50 ms) whose primary culprit was this script. */
  longTasks: number;
}

export interface PartyTotals {
  requests: number;
  bytes: number;
  cpuMs: number;
  domains: number;
}

export interface ThirdPartyOrigin {
  domain: string;
  requests: number;
  bytes: number;
  cpuMs: number;
}

export interface PartyBreakdown {
  /** Base domain derived from the first document request, or null when no document request exists. */
  primaryDomain: string | null;
  firstParty: PartyTotals;
  thirdParty: PartyTotals;
  topThirdParties: ThirdPartyOrigin[];
}

export interface WasmModule {
  name: string;
  url?: string;
  size: number;
  loadTime: number;
  compileTime: number;
  instantiateTime: number;
  memoryUsage: number;
}

export interface GLBFile {
  name: string;
  url?: string;
  size: number;
  loadTime: number;
  /** 0 when the profile does not say. Traces only carry these for instrumented loaders. */
  vertices: number;
  textures: number;
  materials: number;
}

export interface DomainInfo {
  domain: string;
  requests: number;
  totalSize: number;
  avgResponseTime: number;
  protocols: string[];
}

export interface ProtocolInfo {
  protocol: string;
  requests: number;
  totalSize: number;
  avgLatency: number;
  domains: string[];
}
