"use client";

import { useMemo } from "react";
import { ActivityTimeline } from "@/components/charts/activity-timeline";
import { NetworkWaterfallChart } from "@/components/charts/network-waterfall-chart";
import { ProtocolPerformanceChart } from "@/components/charts/protocol-performance-chart";
import { DomainDistributionChart } from "@/components/charts/domain-distribution-chart";
import { WasmPerformanceChart } from "@/components/charts/wasm-performance-chart";
import { GlbComplexityChart } from "@/components/charts/glb-complexity-chart";
import { buildActivityLanes, getMilestones, getTraceWindow } from "@/lib/timeline";
import type { ComplexPerformanceData } from "@/types/profiling-type";

/** Overview tab: what happened over time first, then where the time and bytes went. */
export default function AdvancedPerformanceCharts({ data }: { data: ComplexPerformanceData }) {
  const timeline = useMemo(() => {
    const window = getTraceWindow(data.traceEvents ?? []);
    const { lanes, bucketMs } = buildActivityLanes(data.traceEvents ?? [], data.networkRequests, window);
    return {
      lanes,
      bucketMs,
      durationMs: bucketMs * (lanes[0]?.values.length ?? 0),
      milestones: getMilestones(data.traceEvents ?? [], window),
    };
  }, [data]);

  return (
    <div className="grid gap-4 sm:gap-6">
      <ActivityTimeline {...timeline} />
      <NetworkWaterfallChart requests={data.networkRequests} milestones={timeline.milestones} />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        <ProtocolPerformanceChart protocols={data.protocols} />
        <DomainDistributionChart domains={data.domains} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        <WasmPerformanceChart modules={data.wasmModules} />
        <GlbComplexityChart files={data.glbFiles} />
      </div>
    </div>
  );
}
