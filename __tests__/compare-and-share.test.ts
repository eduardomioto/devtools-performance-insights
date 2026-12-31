import { analyzeProfile } from "@/lib/data-processing";
import { buildComparisonMarkdown, compareProfiles, formatVitalDelta } from "@/lib/compare";
import { generateComplexSampleData } from "@/lib/sample-data";
import {
  buildCompareShareUrl,
  buildSharedComparison,
  buildSharedReport,
  buildShareUrl,
  COMPARE_PREFIX_COMPRESSED,
  decodeSharedComparison,
  decodeSharedReport,
  encodeSharedComparison,
  encodeSharedReport,
  isSharedComparisonHash,
  isSharedHash,
  SHARE_PREFIX_COMPRESSED,
  SHARE_PREFIX_PLAIN,
  sharedComparisonToProfileComparison,
  sharedReportToWebVitals,
} from "@/lib/share";
import { mainThreadName, ms, nav, request, runTask } from "./helpers";

function fastTrace() {
  return analyzeProfile(
    {
      metadata: {},
      traceEvents: [
        mainThreadName(),
        nav(),
        ...request("doc", "https://example.com/", 0, 120, { resourceType: "Document", responseAt: 90, size: 12_000 }),
        ...request("js", "https://example.com/app.js", 120, 280, {
          resourceType: "Script",
          protocol: "h3",
          size: 45_000,
        }),
        { name: "firstContentfulPaint", ph: "R", ts: ms(350), pid: 1, tid: 1, args: {} },
        {
          name: "largestContentfulPaint::Candidate",
          ph: "R",
          ts: ms(600),
          pid: 1,
          tid: 1,
          args: { data: { type: "image", size: 80_000 } },
        },
        runTask(400, 25),
      ],
    },
    { kind: "upload", fileName: "after.json" }
  );
}

function slowTrace() {
  return analyzeProfile(
    {
      metadata: {},
      traceEvents: [
        mainThreadName(),
        nav(),
        ...request("doc", "https://example.com/", 0, 1400, {
          resourceType: "Document",
          responseAt: 1100,
          protocol: "http/1.1",
          size: 20_000,
        }),
        ...request("js", "https://example.com/big.js", 1400, 3200, {
          resourceType: "Script",
          protocol: "http/1.1",
          size: 800_000,
        }),
        ...request("fail", "https://example.com/missing.js", 1500, 1700, { status: 500, size: 0 }),
        { name: "firstContentfulPaint", ph: "R", ts: ms(2200), pid: 1, tid: 1, args: {} },
        {
          name: "largestContentfulPaint::Candidate",
          ph: "R",
          ts: ms(4600),
          pid: 1,
          tid: 1,
          args: { data: { type: "image", size: 220_000 } },
        },
        runTask(2400, 360),
        {
          name: "LayoutShift",
          ph: "I",
          ts: ms(2600),
          pid: 1,
          tid: 1,
          args: { data: { score: 0.3, had_recent_input: false } },
        },
      ],
    },
    { kind: "upload", fileName: "before.json" }
  );
}

describe("profile comparison", () => {
  it("computes score, Web Vitals, totals and issue diffs between before and after", () => {
    const before = slowTrace();
    const after = fastTrace();
    const cmp = compareProfiles(before, after);

    expect(cmp.beforeLabel).toBe("before.json");
    expect(cmp.afterLabel).toBe("after.json");
    expect(cmp.score.after).toBeGreaterThan(cmp.score.before);
    expect(cmp.score.delta).toBe(cmp.score.after - cmp.score.before);
    expect(cmp.score.direction).toBe("improved");

    const lcp = cmp.vitals.find((v) => v.key === "LCP")!;
    expect(lcp.direction).toBe("improved");
    expect(lcp.delta).toBeCloseTo(-4000, 0);
    expect(formatVitalDelta("LCP", lcp.delta!)).toBe("−4.00 s");

    const inp = cmp.vitals.find((v) => v.key === "INP")!;
    expect(inp.direction).toBe("unavailable");
    expect(inp.delta).toBeNull();

    expect(cmp.issues.resolved.length).toBeGreaterThan(0);
    expect(cmp.issues.introduced).toHaveLength(0);

    const md = buildComparisonMarkdown(cmp, new Date("2026-12-31T00:00:00Z"));
    expect(md).toContain("# Performance comparison: before.json → after.json");
    expect(md).toContain("## Web Vitals");
    expect(md).toContain("## Resolved issues");
  });

  it("reports unchanged when comparing a profile to itself", () => {
    const sample = generateComplexSampleData();
    const cmp = compareProfiles(sample, sample);

    expect(cmp.score.delta).toBe(0);
    expect(cmp.score.direction).toBe("unchanged");
    expect(cmp.issues.resolved).toHaveLength(0);
    expect(cmp.issues.introduced).toHaveLength(0);
    expect(cmp.issues.persisting.length).toBeGreaterThan(0);
    expect(cmp.totals.some((t) => t.id === "wasm-compile")).toBe(true);
    expect(cmp.totals.some((t) => t.id === "glb-weight")).toBe(true);
  });
});

describe("client-side shareable links", () => {
  it("encodes and decodes a compressed shared summary cleanly without leaking raw request URLs", async () => {
    const sample = generateComplexSampleData();
    const report = buildSharedReport(sample);
    const hash = await encodeSharedReport(report);

    expect(isSharedHash(hash)).toBe(true);
    expect(hash.startsWith(`#${SHARE_PREFIX_COMPRESSED}`)).toBe(true);
    expect(hash.length).toBeLessThan(2500);

    const decoded = await decodeSharedReport(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.score).toBe(report.score);
    expect(decoded!.name).toBe("Sample profile");
    expect(decoded!.vitals).toEqual(report.vitals);
    expect(decoded!.stats).toEqual(report.stats);
    expect(decoded!.issues.length).toBe(report.issues.length);

    // Raw request URLs are excluded from the shared snapshot for privacy.
    expect(JSON.stringify(decoded)).not.toContain("https://cdn.example");

    const vitals = sharedReportToWebVitals(decoded!);
    expect(vitals.metrics.LCP.rating).toBe("poor");

    const url = await buildShareUrl(sample, "https://www.perfinsights.link/#old");
    expect(url.startsWith("https://www.perfinsights.link/#r1z=")).toBe(true);
  });

  it("also decodes uncompressed r1u hashes for fallback compatibility", async () => {
    const report = buildSharedReport(fastTrace());
    const bytes = new TextEncoder().encode(JSON.stringify(report));
    const b64 = Buffer.from(bytes).toString("base64url");
    const decoded = await decodeSharedReport(`#${SHARE_PREFIX_PLAIN}${b64}`);

    expect(decoded).not.toBeNull();
    expect(decoded!.name).toBe("after.json");
    expect(decoded!.score).toBe(report.score);
  });

  it("rejects malformed, tampered or oversized hashes safely", async () => {
    expect(await decodeSharedReport("")).toBeNull();
    expect(await decodeSharedReport("#other=123")).toBeNull();
    expect(await decodeSharedReport(`#${SHARE_PREFIX_COMPRESSED}!!!not-base64`)).toBeNull();
    expect(await decodeSharedReport(`#${SHARE_PREFIX_COMPRESSED}AAAA`)).toBeNull();
    expect(await decodeSharedReport(`#${SHARE_PREFIX_PLAIN}${"a".repeat(20_000)}`)).toBeNull();

    const invalidScore = Buffer.from(JSON.stringify({ ...buildSharedReport(fastTrace()), score: 999 })).toString(
      "base64url"
    );
    expect(await decodeSharedReport(`#${SHARE_PREFIX_PLAIN}${invalidScore}`)).toBeNull();

    const badArticle = buildSharedReport(slowTrace());
    badArticle.issues[0].article = "../../etc/passwd";
    const encodedBadArticle = Buffer.from(JSON.stringify(badArticle)).toString("base64url");
    const sanitized = await decodeSharedReport(`#${SHARE_PREFIX_PLAIN}${encodedBadArticle}`);
    expect(sanitized).not.toBeNull();
    expect(sanitized!.issues[0].article).toBeUndefined();
  });

  it("encodes, decodes and rehydrates shareable comparison links (#c1z=)", async () => {
    const cmp = compareProfiles(slowTrace(), fastTrace());
    const hash = await encodeSharedComparison(buildSharedComparison(cmp));

    expect(isSharedComparisonHash(hash)).toBe(true);
    expect(isSharedHash(hash)).toBe(true);
    expect(hash.startsWith(`#${COMPARE_PREFIX_COMPRESSED}`)).toBe(true);
    expect(hash.length).toBeLessThan(1500);

    const decoded = await decodeSharedComparison(hash);
    expect(decoded).not.toBeNull();
    const rehydrated = sharedComparisonToProfileComparison(decoded!);
    expect(rehydrated.score.before).toBe(cmp.score.before);
    expect(rehydrated.score.after).toBe(cmp.score.after);
    expect(rehydrated.score.delta).toBe(cmp.score.delta);
    expect(rehydrated.issues.resolved.length).toBe(cmp.issues.resolved.length);

    const fullUrl = await buildCompareShareUrl(cmp, "https://www.perfinsights.link/#old");
    expect(fullUrl.startsWith("https://www.perfinsights.link/#c1z=")).toBe(true);
    expect(await decodeSharedComparison(`#${COMPARE_PREFIX_COMPRESSED}broken!!!`)).toBeNull();
  });
});
