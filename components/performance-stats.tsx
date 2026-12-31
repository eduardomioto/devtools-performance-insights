import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { getPerformanceScore, getCriticalIssuesCount } from "@/lib/performance-utils";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface PerformanceStatsProps {
  data: ComplexPerformanceData;
}

function scoreTone(score: number) {
  if (score >= 90) return { text: "text-positive", bar: "bg-positive", label: "Good" };
  if (score >= 50) return { text: "text-warning", bar: "bg-warning", label: "Needs work" };
  return { text: "text-destructive", bar: "bg-destructive", label: "Poor" };
}

export function PerformanceStats({ data }: PerformanceStatsProps) {
  const performanceScore = getPerformanceScore(data);
  const criticalIssuesCount = getCriticalIssuesCount(data);
  const tone = scoreTone(performanceScore);

  const stats = [
    {
      label: "Network requests",
      value: data.networkRequests.length,
      tooltip: "Total HTTP requests across all domains and protocols",
    },
    {
      label: "WASM modules",
      value: data.wasmModules.length,
      tooltip: "WebAssembly modules with compilation and execution metrics",
    },
    {
      label: "3D models",
      value: data.glbFiles.length,
      tooltip: "GLB/GLTF 3D model files with complexity analysis",
    },
    {
      label: "Domains",
      value: data.domains.length,
      tooltip: "Unique domains with DNS and connection analysis",
    },
    {
      label: "Critical issues",
      value: criticalIssuesCount,
      tooltip: "High-impact performance issues requiring immediate attention",
      danger: criticalIssuesCount > 0,
    },
  ];

  return (
    <TooltipProvider>
      <section
        aria-label="Profile summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-3 lg:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="col-span-2 flex cursor-help flex-col justify-between gap-6 bg-card p-6 sm:col-span-3 lg:col-span-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-muted-foreground">Performance score</span>
                <span className={`text-xs ${tone.text}`}>{tone.label}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="num text-5xl font-medium leading-none text-foreground">{performanceScore}</span>
                <span className="num text-sm text-muted-foreground">/ 100</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-neutral-800">
                <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${performanceScore}%` }} />
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Overall performance score based on WASM, GLB, and network metrics</p>
          </TooltipContent>
        </Tooltip>

        {stats.map((stat) => (
          <Tooltip key={stat.label}>
            <TooltipTrigger asChild>
              <div className="flex cursor-help flex-col justify-between gap-6 bg-card p-5 transition-colors hover:bg-[#101012]">
                <span className="text-[13px] text-muted-foreground">{stat.label}</span>
                <span
                  className={`num text-3xl font-medium leading-none ${stat.danger ? "text-destructive" : "text-foreground"}`}
                >
                  {stat.value}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{stat.tooltip}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </section>
    </TooltipProvider>
  );
}
