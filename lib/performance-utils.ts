import type { ComplexPerformanceData } from "@/types/profiling-type";

export interface ScorePenalty {
  /** What was found, e.g. "10 WASM modules compile for more than 100 ms". */
  label: string;
  points: number;
}

/** Every rule that took points off the score, largest first. Same rules as the /scoring page. */
export function getScoreBreakdown(data: ComplexPerformanceData): ScorePenalty[] {
  if (!data) return [];
  const slowWasm = data.wasmModules.filter((mod) => mod.compileTime > 100).length;
  const bigGlb = data.glbFiles.filter((file) => file.size > 1000000).length;
  const slowRequests = data.networkRequests.filter((req) => req.duration > 1000).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const penalties: ScorePenalty[] = [
    {
      label: `${plural(slowWasm, "WASM module compiles", "WASM modules compile")} for more than 100 ms`,
      points: slowWasm * 5,
    },
    { label: `${plural(bigGlb, "3D model is", "3D models are")} larger than 1 MB`, points: bigGlb * 10 },
    {
      label: `${data.networkRequests.length} requests, more than the 100 budget`,
      points: data.networkRequests.length > 100 ? 15 : 0,
    },
    { label: `${plural(slowRequests, "request takes", "requests take")} longer than 1 s`, points: slowRequests * 2 },
  ];
  return penalties.filter((p) => p.points > 0).sort((a, b) => b.points - a.points);
}

export function getPerformanceScore(data: ComplexPerformanceData): number {
  if (!data) return 0;
  const lost = getScoreBreakdown(data).reduce((sum, p) => sum + p.points, 0);
  return Math.round(Math.max(0, 100 - lost));
}

export function getScoreColor(score: number): string {
  if (score >= 90) return "text-green-400";
  if (score >= 70) return "text-yellow-400";
  if (score >= 50) return "text-orange-400";
  return "text-red-400";
}

export function getCriticalIssuesCount(data: ComplexPerformanceData): number {
  return (
    data.wasmModules.filter((m) => m.compileTime > 100).length +
    data.glbFiles.filter((f) => f.size > 20000000).length +
    data.networkRequests.filter((r) => r.duration > 2000).length +
    (data.networkRequests.length > 200 ? 1 : 0)
  );
}
