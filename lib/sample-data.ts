import type { ComplexPerformanceData } from "@/types/profiling-type";
import { analyzeProfile, type RawProfile } from "@/lib/data-processing";
import type { TraceEvent } from "@/lib/timeline";

/*
  The sample is a synthetic Chrome trace of a 3D product configurator, built to look like a real
  recording: a page load, two interactions, WASM decoders and heavy glTF models. It goes through the
  same analyzeProfile() pipeline as an uploaded file, so every view agrees and the parser is exercised.
  It is deterministic (seeded), so the dashboard and the tests see the same numbers every time.
*/

const T0 = 1_000_000_000; // navigationStart, in µs like a real trace
const PID = 1;
const TID = 1;
const MS = 1000;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RequestSpec {
  url: string;
  start: number; // ms
  duration: number; // ms
  size: number; // bytes
  resourceType: string;
  mimeType: string;
  protocol: string;
  priority: string;
  status?: number;
  renderBlocking?: string;
}

const PROTOCOL: Record<string, string> = {
  "shop.example.com": "h2",
  "cdn.example.com": "h3",
  "assets.example.com": "h2",
  "img.example-cdn.com": "h2",
  "fonts.gstatic.com": "h3",
  "api.example.com": "h2",
  "analytics.example.net": "http/1.1",
  "ads.example-partner.com": "http/1.1",
};

function requestSpecs(rand: () => number): RequestSpec[] {
  const specs: RequestSpec[] = [];
  const add = (
    host: string,
    path: string,
    start: number,
    duration: number,
    size: number,
    resourceType: string,
    mimeType: string,
    extra: Partial<RequestSpec> = {}
  ) =>
    specs.push({
      url: `https://${host}${path}`,
      start: Math.round(start),
      duration: Math.round(duration),
      size: Math.round(size),
      resourceType,
      mimeType,
      protocol: PROTOCOL[host],
      priority: extra.priority ?? "Low",
      ...extra,
    });

  add("shop.example.com", "/configurator", 0, 780, 48_000, "Document", "text/html", {
    priority: "VeryHigh",
    renderBlocking: "non_blocking",
  });

  // Head: render-blocking CSS and scripts
  add("cdn.example.com", "/css/app.4f2a.css", 660, 240, 86_000, "Stylesheet", "text/css", {
    priority: "VeryHigh",
    renderBlocking: "blocking",
  });
  add("cdn.example.com", "/css/theme.9b1c.css", 665, 190, 34_000, "Stylesheet", "text/css", {
    priority: "VeryHigh",
    renderBlocking: "blocking",
  });
  add("cdn.example.com", "/js/vendor.c81e.js", 670, 420, 412_000, "Script", "text/javascript", {
    priority: "High",
    renderBlocking: "blocking",
  });
  add("cdn.example.com", "/js/app.7d3f.js", 672, 380, 268_000, "Script", "text/javascript", {
    priority: "High",
    renderBlocking: "blocking",
  });
  add("cdn.example.com", "/css/print.css", 680, 120, 6_000, "Stylesheet", "text/css", {
    renderBlocking: "non_blocking",
  });
  add("cdn.example.com", "/css/icons.css", 690, 140, 22_000, "Stylesheet", "text/css", {
    renderBlocking: "non_blocking",
  });

  // Deferred scripts
  for (let i = 0; i < 14; i++) {
    add(
      "cdn.example.com",
      `/js/chunk-${(i * 2654435761) % 9973}.js`,
      1100 + i * 60,
      90 + rand() * 260,
      18_000 + rand() * 120_000,
      "Script",
      "text/javascript"
    );
  }
  add("cdn.example.com", "/js/configurator.2e9a.js", 1450, 520, 640_000, "Script", "text/javascript", {
    priority: "High",
  });

  // Fonts
  for (const [i, f] of ["inter-400", "inter-600", "inter-700", "mono-400"].entries()) {
    add(
      "fonts.gstatic.com",
      `/s/${f}.woff2`,
      900 + i * 15,
      260 + rand() * 180,
      24_000 + rand() * 12_000,
      "Font",
      "font/woff2",
      { priority: "High" }
    );
  }

  // LCP image: injected by JavaScript, so it is discovered late
  add("img.example-cdn.com", "/hero/configurator-hero.avif", 2200, 1650, 482_000, "Image", "image/avif", {
    priority: "High",
  });

  // Product imagery and thumbnails
  for (let i = 0; i < 58; i++) {
    const start = 2000 + rand() * 9000;
    add(
      "img.example-cdn.com",
      `/products/thumb-${100 + i}.webp`,
      start,
      60 + rand() * 420,
      8_000 + rand() * 70_000,
      "Image",
      "image/webp"
    );
  }
  add("img.example-cdn.com", "/products/gallery-large.jpg", 4600, 1300, 1_900_000, "Image", "image/jpeg");

  // API calls
  for (let i = 0; i < 18; i++) {
    add(
      "api.example.com",
      `/v2/${["price", "stock", "variants", "reviews"][i % 4]}?sku=${4400 + i}`,
      1900 + i * 420 + rand() * 200,
      80 + rand() * 300,
      1_200 + rand() * 9_000,
      "Fetch",
      "application/json"
    );
  }
  add("api.example.com", "/v2/configurator/state", 2050, 1480, 64_000, "Fetch", "application/json", {
    priority: "High",
  });
  add("api.example.com", "/v2/recommendations", 9800, 1250, 22_000, "Fetch", "application/json");

  // Third parties on HTTP/1.1
  for (let i = 0; i < 8; i++) {
    add(
      "analytics.example.net",
      `/collect?e=${i}`,
      2400 + i * 900,
      120 + rand() * 340,
      400 + rand() * 900,
      "Ping",
      "text/plain"
    );
  }
  add("analytics.example.net", "/pixel-legacy.gif", 2600, 310, 0, "Image", "image/gif", { status: 404 });
  add("ads.example-partner.com", "/tag.js", 2300, 680, 96_000, "Script", "text/javascript");
  add("ads.example-partner.com", "/slot?size=300x250", 3000, 540, 41_000, "Fetch", "text/html");

  // WebAssembly decoders and physics
  add("assets.example.com", "/wasm/physics.wasm", 2600, 1350, 4_300_000, "Fetch", "application/wasm", {
    priority: "High",
  });
  add("assets.example.com", "/wasm/draco_decoder.wasm", 2650, 520, 1_250_000, "Fetch", "application/wasm", {
    priority: "High",
  });
  add("assets.example.com", "/wasm/basis_transcoder.wasm", 2700, 360, 520_000, "Fetch", "application/wasm");

  // 3D models
  add("assets.example.com", "/models/car-body.glb", 3100, 6800, 29_400_000, "Fetch", "model/gltf-binary", {
    priority: "High",
  });
  add("assets.example.com", "/models/interior.glb", 3200, 2150, 6_400_000, "Fetch", "model/gltf-binary");
  add("assets.example.com", "/models/wheels.glb", 3250, 1180, 2_700_000, "Fetch", "model/gltf-binary");
  add("assets.example.com", "/models/badge.glb", 3300, 240, 410_000, "Fetch", "model/gltf-binary");

  return specs;
}

function networkEvents(specs: RequestSpec[]): TraceEvent[] {
  const events: TraceEvent[] = [];
  specs.forEach((r, i) => {
    const requestId = `1000.${i + 1}`;
    const send = T0 + r.start * MS;
    const end = send + r.duration * MS;
    const firstByte = send + (i === 0 ? 620 : Math.min(r.duration * 0.45, 180 + (i % 7) * 40)) * MS;
    const base = { cat: "devtools.timeline", ph: "I", pid: PID, tid: TID };
    events.push(
      {
        ...base,
        name: "ResourceSendRequest",
        ts: send,
        args: {
          data: {
            requestId,
            url: r.url,
            requestMethod: "GET",
            priority: r.priority,
            resourceType: r.resourceType,
            renderBlocking: r.renderBlocking,
          },
        },
      },
      {
        ...base,
        name: "ResourceReceiveResponse",
        ts: firstByte,
        args: {
          data: {
            requestId,
            statusCode: r.status ?? 200,
            protocol: r.protocol,
            mimeType: r.mimeType,
            encodedDataLength: 0,
          },
        },
      },
      {
        ...base,
        name: "ResourceFinish",
        ts: end,
        args: { data: { requestId, encodedDataLength: r.size, decodedBodyLength: Math.round(r.size * 1.4) } },
      }
    );
  });
  return events;
}

function task(start: number, duration: number, children: TraceEvent[] = []): TraceEvent[] {
  return [
    {
      name: "RunTask",
      cat: "disabled-by-default-devtools.timeline",
      ph: "X",
      pid: PID,
      tid: TID,
      ts: T0 + start * MS,
      dur: duration * MS,
      args: {},
    },
    ...children,
  ];
}

function child(
  name: string,
  start: number,
  duration: number,
  data: Record<string, unknown> = {},
  cat = "devtools.timeline"
): TraceEvent {
  return { name, cat, ph: "X", pid: PID, tid: TID, ts: T0 + start * MS, dur: duration * MS, args: { data } };
}

function mainThreadEvents(rand: () => number): TraceEvent[] {
  const ev: TraceEvent[] = [];
  const cdn = "https://cdn.example.com";
  const assets = "https://assets.example.com";

  // Long tasks (the ones that set TBT and delay input)
  ev.push(...task(800, 72, [child("ParseHTML", 801, 70)]));
  ev.push(...task(1060, 310, [child("EvaluateScript", 1062, 300, { url: `${cdn}/js/app.7d3f.js` })]));
  ev.push(...task(1700, 120, [child("EvaluateScript", 1701, 116, { url: `${cdn}/js/vendor.c81e.js` })]));
  ev.push(...task(3980, 150, [child("FunctionCall", 3982, 146, { url: `${cdn}/js/configurator.2e9a.js` })]));
  ev.push(
    ...task(4300, 230, [
      {
        name: "v8.wasm.compiledModule",
        cat: "v8.wasm",
        ph: "X",
        pid: PID,
        tid: TID,
        ts: T0 + 4302 * MS,
        dur: 210 * MS,
        args: { url: `${assets}/wasm/physics.wasm` },
      },
    ])
  );
  ev.push(
    ...task(4600, 150, [
      {
        name: "v8.wasm.compiledModule",
        cat: "v8.wasm",
        ph: "X",
        pid: PID,
        tid: TID,
        ts: T0 + 4602 * MS,
        dur: 140 * MS,
        args: { url: `${assets}/wasm/draco_decoder.wasm` },
      },
    ])
  );
  ev.push(
    ...task(4800, 70, [
      {
        name: "v8.wasm.compiledModule",
        cat: "v8.wasm",
        ph: "X",
        pid: PID,
        tid: TID,
        ts: T0 + 4801 * MS,
        dur: 60 * MS,
        args: { url: `${assets}/wasm/basis_transcoder.wasm` },
      },
    ])
  );
  for (const [i, url] of ["physics.wasm", "draco_decoder.wasm", "basis_transcoder.wasm"].entries()) {
    ev.push({
      name: "v8.wasm.instantiateModule",
      cat: "v8.wasm",
      ph: "X",
      pid: PID,
      tid: TID,
      ts: T0 + (4900 + i * 30) * MS,
      dur: (18 + i * 4) * MS,
      args: { url: `${assets}/wasm/${url}` },
    });
  }
  // Click handler (INP) and a key press
  ev.push(
    ...task(9520, 130, [
      child("EventDispatch", 9521, 126, { type: "click" }),
      child("FunctionCall", 9522, 120, { url: `${cdn}/js/configurator.2e9a.js` }),
    ])
  );
  ev.push(...task(11800, 70, [child("EventDispatch", 11801, 66, { type: "keydown" })]));

  // Background work: short tasks with scripting, layout, paint and GC
  for (let t = 500; t < 14000; t += 40 + rand() * 60) {
    const busy = (t > 1000 && t < 2400) || (t > 3800 && t < 5200) ? 2 : 1;
    const d = (3 + rand() * 14) * busy;
    const kind = rand();
    const name = kind < 0.45 ? "FunctionCall" : kind < 0.7 ? "Layout" : kind < 0.9 ? "Paint" : "MinorGC";
    ev.push(...task(t, d + 1, [child(name, t + 0.5, d, {}, name === "MinorGC" ? "v8" : "devtools.timeline")]));
  }
  // WebGL frames once the scene is up
  for (let t = 5000; t < 14000; t += 100) {
    ev.push(child("WebGLRenderingContext.drawElements", t, 4 + rand() * 6, {}, "gpu"));
  }
  return ev;
}

function pageEvents(): TraceEvent[] {
  const mark = (name: string, ms: number, data: Record<string, unknown> = {}): TraceEvent => ({
    name,
    cat: "blink.user_timing,loading",
    ph: "R",
    pid: PID,
    tid: TID,
    ts: T0 + ms * MS,
    args: { data },
  });
  const shift = (ms: number, score: number, hadRecentInput = false): TraceEvent => ({
    name: "LayoutShift",
    cat: "loading",
    ph: "I",
    pid: PID,
    tid: TID,
    ts: T0 + ms * MS,
    args: { data: { score, weighted_score_delta: score, had_recent_input: hadRecentInput, is_main_frame: true } },
  });
  const interaction = (id: number, ms: number, duration: number, type: string, interactionId: number): TraceEvent[] => [
    {
      name: "EventTiming",
      cat: "devtools.timeline",
      ph: "b",
      pid: PID,
      tid: TID,
      id: `0x${id.toString(16)}`,
      ts: T0 + ms * MS,
      args: { data: { type, interactionId, duration } },
    },
    {
      name: "EventTiming",
      cat: "devtools.timeline",
      ph: "e",
      pid: PID,
      tid: TID,
      id: `0x${id.toString(16)}`,
      ts: T0 + (ms + duration) * MS,
      args: {},
    },
  ];

  return [
    { name: "thread_name", ph: "M", pid: PID, tid: TID, args: { name: "CrRendererMain" } },
    { name: "thread_name", ph: "M", pid: 0, tid: 1, args: { name: "CrBrowserMain" } },
    mark("navigationStart", 0, {
      documentLoaderURL: "https://shop.example.com/configurator",
      isOutermostMainFrame: true,
    }),
    mark("firstContentfulPaint", 1580),
    mark("largestContentfulPaint::Candidate", 1600, { type: "text", size: 31_000 }),
    mark("MarkDOMContent", 1980),
    mark("largestContentfulPaint::Candidate", 4420, {
      type: "image",
      size: 486_000,
      url: "https://img.example-cdn.com/hero/configurator-hero.avif",
    }),
    mark("MarkLoad", 5150),
    shift(1900, 0.031),
    shift(2450, 0.052),
    shift(2980, 0.061),
    shift(9600, 0.21, true),
    ...interaction(1, 9505, 64, "pointerdown", 7001),
    ...interaction(2, 9510, 288, "click", 7001),
    ...interaction(3, 11795, 112, "keydown", 7002),
  ];
}

export function generateSampleProfile(): RawProfile {
  const rand = mulberry32(20261231);
  const events = [...pageEvents(), ...networkEvents(requestSpecs(rand)), ...mainThreadEvents(rand)];
  events.sort((a, b) => (a.ts ?? 0) - (b.ts ?? 0));
  return {
    traceEvents: events,
    metadata: { source: "PerfAnalyzer sample", startTime: "2026-12-31T12:00:00.000Z" },
  };
}

export function generateComplexSampleData(): ComplexPerformanceData {
  return analyzeProfile(generateSampleProfile(), { kind: "sample", fileName: "sample-configurator.json" });
}
