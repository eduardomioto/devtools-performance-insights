import type { ComplexPerformanceData, NetworkRequest } from "@/types/profiling-type";
import { fileNameFromUrl, formatBytes, formatCount, formatMs, formatPercent } from "@/lib/format";
import { isFailed, MB } from "@/lib/performance-utils";
import {
  formatThreshold,
  formatVital,
  VITAL_ARTICLES,
  VITAL_NAMES,
  VITAL_THRESHOLDS,
  type VitalKey,
} from "@/lib/web-vitals";

export type Severity = "critical" | "warning" | "info";

export interface Evidence {
  columns: string[];
  /** Right-align these column indexes (numbers). */
  numeric?: number[];
  rows: string[][];
  /** Rows left out of `rows`, for an "and N more" note. */
  more?: number;
}

export interface Fix {
  /** One line: the change to make. */
  title: string;
  steps: string[];
  snippet?: { label: string; code: string };
}

export interface Issue {
  id: string;
  severity: Severity;
  category: "Web Vitals" | "Network" | "WebAssembly" | "3D models";
  title: string;
  /** What the profile shows, with its numbers. */
  summary: string;
  /** What fixing it would change, computed from the profile. Absent when it cannot be computed honestly. */
  impact?: string;
  evidence?: Evidence;
  fix: Fix;
  article?: string;
}

export interface PassedCheck {
  id: string;
  title: string;
  detail: string;
}

export interface Diagnosis {
  issues: Issue[];
  passed: PassedCheck[];
  counts: Record<Severity, number>;
}

/** When a finding is critical. Rendered on /scoring; keep in step with the rules below. */
export const CRITICAL_RULES: { rule: string; article: string }[] = [
  { rule: "A Web Vital (LCP, INP, CLS, FCP, TTFB or TBT) is in the poor range", article: "largest-contentful-paint" },
  { rule: "A 3D model is larger than 20 MB", article: "glb-model-weight" },
  { rule: "A request got a 5xx server error", article: "network-requests" },
];

const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
const TOP = 8;
const plural = (n: number, one: string, many = `${one}s`) => `${formatCount(n)} ${n === 1 ? one : many}`;
const name = (url: string) => fileNameFromUrl(url) || url;

function top<T>(items: T[], row: (item: T) => string[], n = TOP): Pick<Evidence, "rows" | "more"> {
  return { rows: items.slice(0, n).map(row), more: Math.max(0, items.length - n) || undefined };
}

/** Every finding the profile supports, worst first, plus the checks it passed. */
export function diagnose(data: ComplexPerformanceData): Diagnosis {
  const issues: Issue[] = [];
  const passed: PassedCheck[] = [];
  vitalIssues(data, issues, passed);
  networkIssues(data, issues, passed);
  wasmIssues(data, issues, passed);
  glbIssues(data, issues, passed);
  issues.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const counts = { critical: 0, warning: 0, info: 0 };
  for (const i of issues) counts[i.severity]++;
  return { issues, passed, counts };
}

/* ---------------------------------------------------------------- Web Vitals */

function vitalIssues(data: ComplexPerformanceData, issues: Issue[], passed: PassedCheck[]) {
  const { metrics, longTasks, layoutShifts, interactions, lcpElement } = data.vitals;
  for (const key of ["LCP", "INP", "CLS", "FCP", "TTFB", "TBT"] as VitalKey[]) {
    const v = metrics[key];
    if (v.value === null || v.rating === null) continue;
    const t = VITAL_THRESHOLDS[key];
    const value = formatVital(key, v.value);
    if (v.rating === "good") {
      passed.push({
        id: `vital-${key}`,
        title: `${key} is good`,
        detail: `${value}, at or under ${formatThreshold(key, t.good)}`,
      });
      continue;
    }
    const severity: Severity = v.rating === "poor" ? "critical" : "warning";
    const base = {
      id: `vital-${key}`,
      severity,
      category: "Web Vitals" as const,
      title: `${VITAL_NAMES[key]} is ${v.rating === "poor" ? "poor" : "slow"}: ${value}`,
      article: VITAL_ARTICLES[key],
    };
    const target = `Good is ${formatThreshold(key, t.good)} or less; poor is above ${formatThreshold(key, t.poor)}.`;

    if (key === "LCP") {
      const req = lcpElement?.url ? data.networkRequests.find((r) => r.url === lcpElement.url) : undefined;
      const bp = data.vitals.lcpBreakdown;
      const rows: string[][] = [];
      if (lcpElement?.type) rows.push(["Element", lcpElement.type === "image" ? "Image" : "Text block"]);
      if (lcpElement?.url) rows.push(["Resource", name(lcpElement.url)]);
      if (bp) {
        rows.push(["TTFB", formatMs(bp.ttfbMs)]);
        if (bp.kind === "image") {
          rows.push(["Resource load delay", formatMs(bp.loadDelayMs)]);
          rows.push(["Resource load duration", formatMs(bp.loadDurationMs)]);
        }
        rows.push(["Element render delay", formatMs(bp.renderDelayMs)]);
      } else {
        if (req?.startTime !== undefined) rows.push(["Request started", formatMs(req.startTime)]);
        if (req) rows.push(["Download took", formatMs(req.duration)]);
      }
      if (req) rows.push(["Size", formatBytes(req.size)]);

      const bottleneck = bp
        ? [
            { label: "TTFB", ms: bp.ttfbMs },
            { label: "resource load delay", ms: bp.loadDelayMs },
            { label: "resource load duration", ms: bp.loadDurationMs },
            { label: "element render delay", ms: bp.renderDelayMs },
          ].sort((a, b) => b.ms - a.ms)[0]
        : null;

      issues.push({
        ...base,
        summary: `The largest element painted at ${value}. ${target}`,
        impact: bottleneck
          ? `The biggest part of LCP is ${bottleneck.label} (${formatMs(bottleneck.ms)}, ${formatPercent(bottleneck.ms / Math.max(v.value, 1))}).`
          : req
            ? `The LCP resource started at ${formatMs(req.startTime ?? 0)} and took ${formatMs(req.duration)} to download.`
            : undefined,
        evidence: rows.length ? { columns: ["LCP element", ""], rows } : undefined,
        fix: {
          title: req ? "Load the LCP resource earlier and make it smaller" : "Paint the largest element sooner",
          steps: [
            "Make the LCP resource discoverable in the HTML, not injected by JavaScript",
            'Give it fetchpriority="high" and do not lazy-load it',
            "Serve images in AVIF or WebP at the size they are displayed",
            "Remove render-blocking CSS and scripts ahead of it",
          ],
          snippet: lcpElement?.url
            ? {
                label: "HTML",
                code: `<link rel="preload" as="image" href="${lcpElement.url}" fetchpriority="high">`,
              }
            : undefined,
        },
      });
    } else if (key === "INP") {
      issues.push({
        ...base,
        summary: `The slowest interaction took ${value} to paint the next frame. ${target}`,
        evidence: {
          columns: ["Interaction", "At", "Duration"],
          numeric: [1, 2],
          ...top(interactions, (i) => [i.type, formatMs(i.start), formatMs(i.duration)], 5),
        },
        fix: {
          title: "Keep event handlers short and yield before heavy work",
          steps: [
            "Do the visible update first, then defer the rest with scheduler.yield() or setTimeout",
            "Move parsing, sorting and other heavy work to a Web Worker",
            "Avoid layout reads right after style writes in the handler",
          ],
          snippet: {
            label: "JavaScript",
            code: `button.addEventListener("click", async () => {\n  showSpinner();            // paint feedback first\n  await scheduler.yield();  // let the browser render\n  doExpensiveWork();\n});`,
          },
        },
      });
    } else if (key === "CLS") {
      issues.push({
        ...base,
        summary: `Content moved by ${value} in the worst burst of layout shifts. ${target}`,
        evidence: layoutShifts.length
          ? {
              columns: ["Shift at", "Score"],
              numeric: [0, 1],
              ...top(
                [...layoutShifts].sort((a, b) => b.score - a.score),
                (s) => [formatMs(s.start), s.score.toFixed(3)],
                5
              ),
            }
          : undefined,
        fix: {
          title: "Reserve space for content that loads late",
          steps: [
            "Set width and height (or aspect-ratio) on images, videos and iframes",
            "Reserve room for ads, embeds and banners before they load",
            "Use font-display: optional or size-adjusted fallback fonts",
            "Animate with transform instead of top, left, width or height",
          ],
          snippet: {
            label: "HTML and CSS",
            code: `<img src="hero.webp" width="1200" height="600" alt="">\n\n/* keeps the ratio from the attributes while staying responsive */\nimg { max-width: 100%; height: auto; }`,
          },
        },
      });
    } else if (key === "TBT") {
      const excess = longTasks.reduce((s, t) => s + Math.max(0, t.duration - 50), 0);
      issues.push({
        ...base,
        summary: `${plural(longTasks.length, "task")} ran longer than 50 ms on the main thread, blocking input for ${value} after the first paint. ${target}`,
        impact: `Splitting these tasks under 50 ms would remove up to ${formatMs(excess)} of blocking time.`,
        evidence: {
          columns: ["Task at", "Duration", "Script"],
          numeric: [0, 1],
          ...top(
            [...longTasks].sort((a, b) => b.duration - a.duration),
            (t) => [formatMs(t.start), formatMs(t.duration), t.url ? name(t.url) : "–"]
          ),
        },
        fix: {
          title: "Break long tasks into chunks under 50 ms",
          steps: [
            "Start with the scripts listed above: they ran the longest tasks",
            "Yield to the main thread between chunks of work",
            "Defer or lazy-load code that is not needed for the first screen",
            "Move CPU-heavy work (parsing, WASM compilation) off the main thread",
          ],
          snippet: {
            label: "JavaScript",
            code: `let last = performance.now();\nfor (const item of items) {\n  process(item);\n  if (performance.now() - last > 40) {\n    await scheduler.yield(); // let input and rendering run\n    last = performance.now();\n  }\n}`,
          },
        },
        article: "total-blocking-time",
      });
    } else if (key === "FCP") {
      const blocking = data.networkRequests.filter((r) => r.renderBlocking === "blocking");
      issues.push({
        ...base,
        summary: `The first text or image appeared at ${value}. ${target}`,
        evidence: blocking.length
          ? {
              columns: ["Render-blocking request", "Duration", "Size"],
              numeric: [1, 2],
              ...top(blocking, (r) => [name(r.url), formatMs(r.duration), formatBytes(r.size)]),
            }
          : undefined,
        fix: {
          title: "Shorten the path to the first paint",
          steps: [
            "Inline the CSS needed for the first screen and load the rest without blocking",
            "Add defer or async to scripts in the <head>",
            "Reduce server response time (see TTFB)",
          ],
        },
      });
    } else if (key === "TTFB") {
      issues.push({
        ...base,
        summary: `The first byte of the page arrived after ${value}. ${target}`,
        fix: {
          title: "Respond faster from the server",
          steps: [
            "Cache the HTML at the CDN edge where the page allows it",
            "Avoid redirects before the final URL",
            "Profile slow database queries and server rendering",
          ],
        },
      });
    }
  }

  // Long tasks are worth listing even when TBT is fine, so a single bad task is not hidden.
  const worst = longTasks.reduce((m, t) => Math.max(m, t.duration), 0);
  if (metrics.TBT.rating === "good" && worst > 200) {
    issues.push({
      id: "long-task",
      severity: "info",
      category: "Web Vitals",
      title: `A single task ran for ${formatMs(worst)}`,
      summary: "Blocking time is low overall, but any input during this task waits for it to finish.",
      evidence: {
        columns: ["Task at", "Duration", "Script"],
        numeric: [0, 1],
        ...top(
          longTasks.filter((t) => t.duration > 200).sort((a, b) => b.duration - a.duration),
          (t) => [formatMs(t.start), formatMs(t.duration), t.url ? name(t.url) : "–"]
        ),
      },
      fix: { title: "Split the task or move it off the main thread", steps: ["Yield between chunks of work"] },
      article: "long-tasks",
    });
  }
}

/* ------------------------------------------------------------------- Network */

function networkIssues(data: ComplexPerformanceData, issues: Issue[], passed: PassedCheck[]) {
  const requests = data.networkRequests;
  if (requests.length === 0) return;
  const totalBytes = requests.reduce((s, r) => s + r.size, 0);
  const row = (r: NetworkRequest) => [name(r.url), formatMs(r.duration), formatBytes(r.size)];
  const cols = { columns: ["Request", "Duration", "Size"], numeric: [1, 2] };

  // Failed requests
  const failed = requests.filter(isFailed);
  if (failed.length) {
    const serverErrors = failed.filter((r) => r.status >= 500).length;
    issues.push({
      id: "failed-requests",
      severity: serverErrors ? "critical" : "warning",
      category: "Network",
      title: `${plural(failed.length, "request")} failed`,
      summary: serverErrors
        ? `${plural(serverErrors, "request")} got a 5xx server error. Every failed request is wasted time and may break part of the page.`
        : "4xx responses and network errors waste a round trip and may break part of the page.",
      evidence: {
        columns: ["Request", "Status", "Domain"],
        ...top(failed, (r) => [name(r.url), r.status > 0 ? String(r.status) : "failed", r.domain]),
      },
      fix: {
        title: "Fix or remove the failing requests",
        steps: [
          "Update stale URLs and remove requests for assets that no longer exist",
          "Check server logs for the 5xx responses",
        ],
      },
      article: "network-requests",
    });
  } else {
    passed.push({
      id: "failed-requests",
      title: "No failed requests",
      detail: `All ${plural(requests.length, "request")} succeeded`,
    });
  }

  // Slow requests
  const slow = requests.filter((r) => r.duration > 1000).sort((a, b) => b.duration - a.duration);
  if (slow.length) {
    issues.push({
      id: "slow-requests",
      severity: "warning",
      category: "Network",
      title: `${plural(slow.length, "request")} took longer than 1 s`,
      summary: `${formatPercent(slow.length / requests.length)} of requests took over a second. The slowest took ${formatMs(slow[0].duration)}.`,
      evidence: { ...cols, ...top(slow, row) },
      fix: {
        title: "Cache, compress and move slow resources closer to users",
        steps: [
          "Serve static assets from a CDN with long-lived cache headers",
          "Compress text with Brotli and images with AVIF or WebP",
          "Lazy-load what is not needed for the first screen",
        ],
      },
      article: "network-requests",
    });
  } else {
    passed.push({
      id: "slow-requests",
      title: "No request took over 1 s",
      detail: "Every request finished within a second",
    });
  }

  // Request count
  if (requests.length > 100) {
    const byType = new Map<string, number>();
    for (const r of requests) byType.set(r.type, (byType.get(r.type) ?? 0) + 1);
    issues.push({
      id: "request-count",
      severity: requests.length > 200 ? "warning" : "info",
      category: "Network",
      title: `${formatCount(requests.length)} requests`,
      summary: `The page made more than ${requests.length > 200 ? 200 : 100} requests. Each one costs a round trip and competes for bandwidth.`,
      evidence: {
        columns: ["Type", "Requests"],
        numeric: [1],
        ...top(
          [...byType.entries()].sort((a, b) => b[1] - a[1]),
          ([t, n]) => [t, formatCount(n)]
        ),
      },
      fix: {
        title: "Bundle, sprite or drop requests",
        steps: [
          "Combine small scripts and stylesheets",
          "Use SVG sprites or icon fonts for icons",
          "Remove unused third-party tags",
        ],
      },
      article: "network-requests",
    });
  } else {
    passed.push({
      id: "request-count",
      title: "Request count within budget",
      detail: `${formatCount(requests.length)} requests, 100 or fewer`,
    });
  }

  // Heavy transfer
  if (totalBytes > 5 * MB) {
    const largest = [...requests].sort((a, b) => b.size - a.size);
    const top5 = largest.slice(0, 5).reduce((s, r) => s + r.size, 0);
    issues.push({
      id: "transfer-size",
      severity: totalBytes > 20 * MB ? "warning" : "info",
      category: "Network",
      title: `${formatBytes(totalBytes)} transferred`,
      summary: "Large pages are slow on mobile networks and cost users data.",
      impact: `The 5 largest files are ${formatBytes(top5)}, ${formatPercent(top5 / totalBytes)} of all bytes.`,
      evidence: { ...cols, ...top(largest, row, 5) },
      fix: {
        title: "Shrink the largest files first",
        steps: ["Compress models, images and WASM", "Load heavy assets after the first screen or on demand"],
      },
      article: "network-requests",
    });
  }

  // HTTP/1.1
  const h1 = requests.filter((r) => r.protocol === "http/1.1" || r.protocol === "http/1.0");
  if (h1.length) {
    const perDomain = new Map<string, number>();
    for (const r of h1) perDomain.set(r.domain, (perDomain.get(r.domain) ?? 0) + 1);
    const busy = [...perDomain.entries()].sort((a, b) => b[1] - a[1]);
    const queued = busy.filter(([, n]) => n > 6);
    issues.push({
      id: "http1",
      severity: queued.length ? "warning" : "info",
      category: "Network",
      title: `${plural(h1.length, "request")} used HTTP/1.1`,
      summary: queued.length
        ? `Chrome opens at most 6 connections per host on HTTP/1.1, so ${plural(queued.length, "domain")} with more than 6 requests queued them.`
        : "HTTP/1.1 sends one request per connection at a time. HTTP/2 and HTTP/3 multiplex them.",
      evidence: {
        columns: ["Domain", "HTTP/1.1 requests"],
        numeric: [1],
        ...top(busy, ([d, n]) => [d, formatCount(n)]),
      },
      fix: {
        title: "Enable HTTP/2 or HTTP/3 on these domains",
        steps: [
          "Turn on HTTP/2 and HTTP/3 at the CDN or load balancer",
          "Ask third-party vendors for an HTTP/2 endpoint",
        ],
      },
      article: "http-protocols",
    });
  } else if (requests.some((r) => r.protocol !== "unknown")) {
    passed.push({ id: "http1", title: "No HTTP/1.1", detail: "Every request used HTTP/2 or newer" });
  }

  // Render-blocking
  const blocking = requests.filter((r) => r.renderBlocking === "blocking");
  const fcp = data.vitals.metrics.FCP.rating;
  // When FCP is slow its issue already lists these requests.
  const coveredByFcp = fcp === "needs-improvement" || fcp === "poor";
  if (blocking.length >= 5 && !coveredByFcp) {
    issues.push({
      id: "render-blocking",
      severity: "info",
      category: "Network",
      title: `${plural(blocking.length, "render-blocking request")}`,
      summary: "The browser waits for these before the first paint.",
      evidence: { ...cols, ...top(blocking, row) },
      fix: {
        title: "Defer what the first screen does not need",
        steps: ["Add defer to scripts", "Split critical CSS"],
      },
      article: "first-contentful-paint",
    });
  }

  // Many domains
  if (data.domains.length > 10) {
    const small = [...data.domains].sort((a, b) => a.requests - b.requests);
    issues.push({
      id: "domains",
      severity: "info",
      category: "Network",
      title: `${data.domains.length} domains`,
      summary: "Each new domain costs a DNS lookup, a TCP and a TLS handshake before its first byte.",
      evidence: {
        columns: ["Domain", "Requests"],
        numeric: [1],
        ...top(small, (d) => [d.domain, formatCount(d.requests)]),
      },
      fix: {
        title: "Self-host or drop domains with few requests",
        steps: ["Serve fonts and libraries from your own origin", "Add preconnect for the domains you keep"],
        snippet: { label: "HTML", code: `<link rel="preconnect" href="https://${small[small.length - 1].domain}">` },
      },
      article: "time-to-first-byte",
    });
  }

  // Heavy third-party footprint
  const { primaryDomain, thirdParty, topThirdParties } = data.partyBreakdown;
  if (primaryDomain && topThirdParties.length > 0) {
    const heavyThirdBytes = thirdParty.bytes > MB && thirdParty.bytes / Math.max(totalBytes, 1) > 0.5;
    const heavyThirdCpu = thirdParty.cpuMs > 250;
    if (heavyThirdBytes || heavyThirdCpu) {
      issues.push({
        id: "third-party",
        severity: thirdParty.cpuMs > 500 ? "warning" : "info",
        category: "Network",
        title: `Third-party origins used ${formatBytes(thirdParty.bytes)}${thirdParty.cpuMs >= 50 ? ` and ${formatMs(thirdParty.cpuMs)} of main-thread time` : ""}`,
        summary: `${plural(thirdParty.domains, "third-party domain")} made ${plural(thirdParty.requests, "request")} (${formatPercent(thirdParty.bytes / Math.max(totalBytes, 1))} of all bytes) outside ${primaryDomain}.`,
        evidence: {
          columns: ["Third-party domain", "Requests", "Bytes", "Main thread"],
          numeric: [1, 2, 3],
          ...top(topThirdParties, (d) => [
            d.domain,
            formatCount(d.requests),
            formatBytes(d.bytes),
            d.cpuMs >= 1 ? formatMs(d.cpuMs) : "–",
          ]),
        },
        fix: {
          title: "Defer, facade or remove heavy third-party scripts",
          steps: [
            "Load analytics, chat widgets and embeds after the first screen or on interaction",
            "Remove tags and pixels that are no longer used",
            "Self-host static libraries and fonts instead of pulling them from third-party CDNs",
          ],
        },
        article: "total-blocking-time",
      });
    }
  }
}

/* --------------------------------------------------------------- WebAssembly */

function wasmIssues(data: ComplexPerformanceData, issues: Issue[], passed: PassedCheck[]) {
  if (data.wasmModules.length === 0) return;
  const slow = data.wasmModules.filter((m) => m.compileTime > 100).sort((a, b) => b.compileTime - a.compileTime);
  if (slow.length === 0) {
    passed.push({
      id: "wasm-compile",
      title: "WASM compiles fast",
      detail: `All ${plural(data.wasmModules.length, "module")} compiled in 100 ms or less`,
    });
    return;
  }
  const total = slow.reduce((s, m) => s + m.compileTime, 0);
  const poor = slow.filter((m) => m.compileTime > 200).length;
  issues.push({
    id: "wasm-compile",
    severity: poor ? "warning" : "info",
    category: "WebAssembly",
    title: `${plural(slow.length, "WASM module")} compiled in more than 100 ms`,
    summary: `Compilation took ${formatMs(total)} in total${poor ? `, and ${plural(poor, "module")} took more than 200 ms` : ""}.`,
    impact: `Streaming compilation overlaps this ${formatMs(total)} with the download instead of adding to it.`,
    evidence: {
      columns: ["Module", "Size", "Compile", "Instantiate"],
      numeric: [1, 2, 3],
      ...top(slow, (m) => [m.name, formatBytes(m.size), formatMs(m.compileTime), formatMs(m.instantiateTime)]),
    },
    fix: {
      title: "Compile while downloading and cache the result",
      steps: [
        "Use WebAssembly.instantiateStreaming instead of fetching an ArrayBuffer",
        "Serve .wasm with Content-Type: application/wasm so streaming works",
        "Split large modules and load the ones not needed at start later",
      ],
      snippet: {
        label: "JavaScript",
        code: `const { instance } = await WebAssembly.instantiateStreaming(\n  fetch("${slow[0].url ?? slow[0].name}"),\n  imports\n);`,
      },
    },
    article: "wasm-compile-time",
  });
}

/* ----------------------------------------------------------------- 3D models */

function glbIssues(data: ComplexPerformanceData, issues: Issue[], passed: PassedCheck[]) {
  if (data.glbFiles.length === 0) return;
  const heavy = data.glbFiles.filter((f) => f.size > MB).sort((a, b) => b.size - a.size);
  if (heavy.length === 0) {
    passed.push({
      id: "glb-size",
      title: "3D models are light",
      detail: `All ${plural(data.glbFiles.length, "model")} are 1 MB or smaller`,
    });
    return;
  }
  const huge = heavy.filter((f) => f.size > 20 * MB).length;
  const total = heavy.reduce((s, f) => s + f.size, 0);
  issues.push({
    id: "glb-size",
    severity: huge ? "critical" : "warning",
    category: "3D models",
    title: `${plural(heavy.length, "3D model")} above 1 MB${huge ? `, ${formatCount(huge)} above 20 MB` : ""}`,
    summary: `These models add up to ${formatBytes(total)}. Large models delay the first render of the scene and use GPU memory.`,
    impact: "Geometry compression (Draco or meshopt) and compressed textures usually shrink models several times over.",
    evidence: {
      columns: ["Model", "Size", "Load time"],
      numeric: [1, 2],
      ...top(heavy, (f) => [f.name, formatBytes(f.size), formatMs(f.loadTime)]),
    },
    fix: {
      title: "Compress geometry and textures",
      steps: [
        "Compress meshes with Draco or meshopt",
        "Convert textures to WebP, or KTX2 for GPU-compressed textures",
        "Ship a low-detail model first and stream the detailed one after",
      ],
      snippet: {
        label: "Shell",
        code: `npx @gltf-transform/cli optimize ${heavy[0].name} ${heavy[0].name.replace(/\.(glb|gltf)$/i, "")}.min.glb \\\n  --compress meshopt --texture-compress webp`,
      },
    },
    article: "glb-model-weight",
  });
}
