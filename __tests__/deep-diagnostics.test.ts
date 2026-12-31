import { analyzeProfile, baseDomain, computePartyBreakdown, extractNetworkRequests } from "@/lib/data-processing";
import { diagnose } from "@/lib/diagnostics";
import { getTraceWindow } from "@/lib/timeline";
import { getScriptAttribution } from "@/lib/web-vitals";
import { mainThreadName, ms, nav, request, runTask, T0 } from "./helpers";

describe("main-frame window selection and cache flags", () => {
  it("prefers the main-frame navigationStart over an earlier iframe navigationStart", () => {
    const events = [
      {
        name: "TracingStartedInBrowser",
        ph: "I",
        ts: T0 - 500_000,
        args: {
          data: {
            frames: [
              { frame: "MAIN", url: "https://example.com/" },
              { frame: "IFRAME", parent: "MAIN", url: "https://ads.third.test/" },
            ],
          },
        },
      },
      {
        name: "navigationStart",
        ph: "R",
        ts: ms(-200),
        args: { frame: "IFRAME", data: { isLoadingMainFrame: false } },
      },
      {
        name: "navigationStart",
        ph: "R",
        ts: ms(0),
        args: { frame: "MAIN", data: { isLoadingMainFrame: true, documentLoaderURL: "https://example.com/" } },
      },
      { name: "loadEventEnd", ph: "R", ts: ms(1200), args: { frame: "MAIN" } },
    ];

    const win = getTraceWindow(events);
    expect(win.originUs).toBe(ms(0));
    expect(win.durationMs).toBeCloseTo(1200, 1);
  });

  it("marks cached and Service Worker responses without counting cached chunks as network transfer", () => {
    const events = [
      nav(),
      {
        name: "ResourceSendRequest",
        ph: "I",
        ts: ms(10),
        args: { data: { requestId: "c1", url: "https://example.com/cached.js", resourceType: "Script" } },
      },
      {
        name: "ResourceReceiveResponse",
        ph: "I",
        ts: ms(12),
        args: {
          data: { requestId: "c1", statusCode: 200, fromCache: true, fromServiceWorker: true, encodedDataLength: 0 },
        },
      },
      { name: "ResourceReceivedData", ph: "I", ts: ms(14), args: { data: { requestId: "c1", dataLength: 50_000 } } },
      { name: "ResourceFinish", ph: "I", ts: ms(15), args: { data: { requestId: "c1", encodedDataLength: 0 } } },
    ];
    const { requests } = extractNetworkRequests(events, getTraceWindow(events));
    expect(requests).toHaveLength(1);
    expect(requests[0].fromCache).toBe(true);
    expect(requests[0].fromServiceWorker).toBe(true);
    expect(requests[0].size).toBe(0);
  });
});

describe("LCP breakdown, script attribution and first-party vs third-party", () => {
  it("computes 4-part LCP breakdown for image LCP elements", () => {
    const data = analyzeProfile({
      metadata: {},
      traceEvents: [
        mainThreadName(),
        nav(),
        ...request("doc", "https://www.shop.com.br/", 0, 450, {
          resourceType: "Document",
          responseAt: 400,
          size: 18_000,
        }),
        ...request("hero", "https://cdn.shop.com.br/hero.avif", 1100, 2100, {
          resourceType: "Image",
          size: 240_000,
        }),
        { name: "firstContentfulPaint", ph: "R", ts: ms(800), pid: 1, tid: 1, args: {} },
        {
          name: "largestContentfulPaint::Candidate",
          ph: "R",
          ts: ms(2800),
          pid: 1,
          tid: 1,
          args: { data: { type: "image", url: "https://cdn.shop.com.br/hero.avif", size: 240_000 } },
        },
      ],
    });

    expect(data.vitals.lcpBreakdown).toEqual({
      ttfbMs: 400,
      loadDelayMs: 700,
      loadDurationMs: 1000,
      renderDelayMs: 700,
      kind: "image",
      url: "https://cdn.shop.com.br/hero.avif",
    });
  });

  it("extracts registrable base domains and separates first-party vs third-party CPU and bytes", () => {
    expect(baseDomain("cdn.shop.com.br")).toBe("shop.com.br");
    expect(baseDomain("www.example.co.uk")).toBe("example.co.uk");
    expect(baseDomain("assets.example.com")).toBe("example.com");

    const data = analyzeProfile({
      metadata: {},
      traceEvents: [
        mainThreadName(),
        nav(),
        ...request("doc", "https://www.example.com/", 0, 150, {
          resourceType: "Document",
          responseAt: 100,
          size: 15_000,
        }),
        ...request("app", "https://cdn.example.com/app.js", 150, 300, { resourceType: "Script", size: 100_000 }),
        ...request("tag", "https://scripts.thirdparty.io/widget.js", 200, 800, {
          resourceType: "Script",
          size: 1_500_000,
        }),
        runTask(300, 320),
        // Nested events for the same script must be unioned (total 300 ms, not 450 ms)
        {
          name: "EvaluateScript",
          ph: "X",
          ts: ms(305),
          dur: 300_000,
          pid: 1,
          tid: 1,
          args: { data: { url: "https://scripts.thirdparty.io/widget.js" } },
        },
        {
          name: "FunctionCall",
          ph: "X",
          ts: ms(350),
          dur: 150_000,
          pid: 1,
          tid: 1,
          args: { data: { url: "https://scripts.thirdparty.io/widget.js" } },
        },
      ],
    });

    const scripts = getScriptAttribution(
      [
        mainThreadName(),
        {
          name: "EvaluateScript",
          ph: "X",
          ts: ms(305),
          dur: 300_000,
          pid: 1,
          tid: 1,
          args: { data: { url: "https://scripts.thirdparty.io/widget.js" } },
        },
        {
          name: "FunctionCall",
          ph: "X",
          ts: ms(350),
          dur: 150_000,
          pid: 1,
          tid: 1,
          args: { data: { url: "https://scripts.thirdparty.io/widget.js" } },
        },
      ],
      "1:1",
      data.vitals.longTasks
    );
    expect(scripts[0].totalMs).toBeCloseTo(300, 1);
    expect(scripts[0].longTasks).toBe(1);

    const party = computePartyBreakdown(data.networkRequests, data.scriptAttribution);
    expect(party.primaryDomain).toBe("example.com");
    expect(party.firstParty.requests).toBe(2);
    expect(party.thirdParty.requests).toBe(1);
    expect(party.thirdParty.bytes).toBe(1_500_000);
    expect(party.thirdParty.cpuMs).toBeCloseTo(300, 1);

    const diag = diagnose(data);
    expect(diag.issues.some((i) => i.id === "third-party")).toBe(true);
  });
});
