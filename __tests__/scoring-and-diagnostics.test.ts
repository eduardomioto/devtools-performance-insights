import { analyzeProfile } from "@/lib/data-processing";
import { diagnose } from "@/lib/diagnostics";
import { getPerformanceScore, getScoreBand, getScoreBreakdown, SCORE_RULES } from "@/lib/performance-utils";
import { buildJsonReport, buildMarkdownReport, reportFileName } from "@/lib/report";
import { generateComplexSampleData } from "@/lib/sample-data";
import type { TraceEvent } from "@/lib/timeline";
import { mainThreadName, ms, nav, request, runTask } from "./helpers";

const fastPage = (): TraceEvent[] => [
  nav(),
  mainThreadName(),
  { name: "firstContentfulPaint", ph: "R", ts: ms(600), args: { data: {} } },
  { name: "largestContentfulPaint::Candidate", ph: "R", ts: ms(900), args: { data: { type: "text" } } },
  runTask(700, 30),
  ...request("1", "https://fast.test/", 0, 200, { resourceType: "Document", responseAt: 150 }),
  ...request("2", "https://fast.test/app.js", 210, 400),
];

describe("score", () => {
  it("is 100 for a fast page with nothing to flag", () => {
    const data = analyzeProfile({ traceEvents: fastPage(), metadata: {} });
    expect(getScoreBreakdown(data)).toEqual([]);
    expect(getPerformanceScore(data)).toBe(100);
    expect(getScoreBand(100)).toBe("good");
  });

  it("caps every rule so one problem cannot zero the score", () => {
    const events = [nav()];
    for (let i = 0; i < 400; i++) events.push(...request(String(i), `https://slow.test/${i}.js`, 0, 3000));
    const data = analyzeProfile({ traceEvents: events, metadata: {} });
    const slow = getScoreBreakdown(data).find((p) => p.ruleId === "slow-requests")!;
    expect(slow.points).toBe(slow.max);
    expect(getPerformanceScore(data)).toBe(100 - 10 - 5);
  });

  it("documents every rule it applies", () => {
    const ids = new Set(SCORE_RULES.map((r) => r.id));
    for (const p of getScoreBreakdown(generateComplexSampleData())) expect(ids.has(p.ruleId)).toBe(true);
  });
});

describe("diagnose", () => {
  it("reports no issues and lists passed checks for a fast page", () => {
    const { issues, passed, counts } = diagnose(analyzeProfile({ traceEvents: fastPage(), metadata: {} }));
    expect(issues).toEqual([]);
    expect(counts.critical).toBe(0);
    expect(passed.map((p) => p.id)).toEqual(
      expect.arrayContaining(["vital-LCP", "vital-FCP", "vital-TTFB", "slow-requests"])
    );
  });

  it("only raises WASM and 3D issues when the profile has them", () => {
    const ids = diagnose(analyzeProfile({ traceEvents: fastPage(), metadata: {} })).issues.map((i) => i.id);
    expect(ids).not.toContain("wasm-compile");
    expect(ids).not.toContain("glb-size");
  });

  it("finds the sample's problems with evidence, worst first", () => {
    const { issues } = diagnose(generateComplexSampleData());
    expect(issues[0].severity).toBe("critical");
    const byId = Object.fromEntries(issues.map((i) => [i.id, i]));
    expect(byId["vital-LCP"].evidence?.rows).toEqual(expect.arrayContaining([["Resource", "configurator-hero.avif"]]));
    expect(byId["vital-TBT"].evidence?.rows[0]).toEqual(["1.06 s", "310 ms", "app.7d3f.js"]);
    expect(byId["glb-size"].severity).toBe("critical");
    expect(byId["http1"].severity).toBe("warning");
    expect(byId["failed-requests"].evidence?.rows[0][1]).toBe("404");
  });
});

describe("sample", () => {
  it("is deterministic", () => {
    const a = generateComplexSampleData();
    const b = generateComplexSampleData();
    expect(getPerformanceScore(a)).toBe(getPerformanceScore(b));
    expect(a.networkRequests).toEqual(b.networkRequests);
  });

  it("lands in the poor band with a non-zero score", () => {
    const score = getPerformanceScore(generateComplexSampleData());
    expect(score).toBeGreaterThan(20);
    expect(score).toBeLessThan(50);
  });
});

describe("reports", () => {
  const data = generateComplexSampleData();
  const date = new Date("2026-12-31T00:00:00Z");

  it("writes a Markdown report with vitals, issues and fixes", () => {
    const md = buildMarkdownReport(data, date);
    expect(md).toMatch(/^# Performance report: sample-configurator.json/);
    expect(md).toContain("| Largest Contentful Paint (LCP) | 4.42 s | Poor |");
    expect(md).toContain("### Critical: Largest Contentful Paint is poor: 4.42 s");
    expect(md).toContain("on 2026-12-31.");
  });

  it("writes JSON without the per-bucket lane arrays", () => {
    const json = buildJsonReport(data, date);
    expect(json.timeline).not.toHaveProperty("lanes");
    expect(json.score).toBe(getPerformanceScore(data));
    expect(() => JSON.stringify(json)).not.toThrow();
  });

  it("names files after the profile", () => {
    expect(reportFileName({ ...data, source: { kind: "upload", fileName: "Trace-2026.json.gz" } }, "md")).toBe(
      "Trace-2026-report.md"
    );
  });
});
