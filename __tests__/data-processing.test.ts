import { analyzeProfile, extractNetworkRequests, normalizeProtocol, resourceTypeOf } from "@/lib/data-processing";
import { getTraceWindow, type TraceEvent } from "@/lib/timeline";
import { nav, request, ms } from "./helpers";

describe("extractNetworkRequests", () => {
  const events: TraceEvent[] = [
    nav(),
    ...request("1", "https://site.test/", 0, 400, { resourceType: "Document", mimeType: "text/html", responseAt: 250 }),
    ...request("2", "https://cdn.test/app.js?v=3", 300, 1500, { protocol: "h3", size: 200_000 }),
    ...request("3", "https://cdn.test/missing.png", 320, 380, { status: 404, protocol: "http/1.1" }),
    ...request("4", "data:image/png;base64,AAAA", 10, 11),
  ];
  const window = getTraceWindow(events);
  const { requests, ttfbMs } = extractNetworkRequests(events, window);

  it("builds one request per requestId and skips data: URLs", () => {
    expect(requests.map((r) => r.url)).toEqual([
      "https://site.test/",
      "https://cdn.test/app.js?v=3",
      "https://cdn.test/missing.png",
    ]);
  });

  it("uses send → finish for start and duration", () => {
    const app = requests[1];
    expect(app.startTime).toBe(300);
    expect(app.duration).toBe(1200);
    expect(app.size).toBe(200_000);
  });

  it("normalises protocol and type", () => {
    expect(requests[1].protocol).toBe("http/3");
    expect(requests[1].type).toBe("script");
    expect(requests[0].type).toBe("document");
    expect(requests[2].status).toBe(404);
  });

  it("measures TTFB from navigation start to the document response", () => {
    expect(ttfbMs).toBe(250);
  });

  it("does not invent a protocol when the response is missing", () => {
    const only: TraceEvent[] = [
      nav(),
      { name: "ResourceSendRequest", ph: "I", ts: ms(5), args: { data: { requestId: "9", url: "https://x.test/a" } } },
    ];
    const { requests: r } = extractNetworkRequests(only, getTraceWindow(only));
    expect(r[0].protocol).toBe("unknown");
    expect(r[0].status).toBe(0);
  });
});

describe("helpers", () => {
  it.each([
    ["h2", "http/2"],
    ["h3", "http/3"],
    ["h3-29", "http/3"],
    ["HTTP/1.1", "http/1.1"],
    ["", "unknown"],
  ])("normalizeProtocol(%s) = %s", (raw, out) => expect(normalizeProtocol(raw)).toBe(out));

  it("detects types from extension and MIME", () => {
    expect(resourceTypeOf("https://a.test/m.glb")).toBe("glb");
    expect(resourceTypeOf("https://a.test/x", undefined, "application/wasm")).toBe("wasm");
    expect(resourceTypeOf("https://a.test/f.woff2")).toBe("font");
    expect(resourceTypeOf("https://a.test/i.avif?w=2")).toBe("image");
  });
});

describe("analyzeProfile", () => {
  it("joins WASM compile events with their download and keeps GLB geometry at 0 when unknown", () => {
    const events: TraceEvent[] = [
      nav(),
      ...request("1", "https://a.test/engine.wasm", 0, 800, { mimeType: "application/wasm", size: 3_000_000 }),
      ...request("2", "https://a.test/car.glb", 0, 2000, { mimeType: "model/gltf-binary", size: 25_000_000 }),
      {
        name: "v8.wasm.compiledModule",
        ph: "X",
        ts: ms(900),
        dur: 150_000,
        args: { url: "https://a.test/engine.wasm" },
      },
    ];
    const data = analyzeProfile({ traceEvents: events, metadata: {} });
    expect(data.wasmModules).toEqual([
      expect.objectContaining({ name: "engine.wasm", size: 3_000_000, loadTime: 800, compileTime: 150 }),
    ]);
    expect(data.glbFiles).toEqual([
      expect.objectContaining({ name: "car.glb", size: 25_000_000, loadTime: 2000, vertices: 0 }),
    ]);
    expect(data.vitals.metrics.LCP.value).toBeNull();
  });
});
