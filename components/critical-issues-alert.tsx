"use client";

import { AlertTriangle, ArrowRight } from "lucide-react";
import { getCriticalIssuesCount } from "@/lib/performance-utils";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface CriticalIssuesAlertProps {
  data: ComplexPerformanceData;
  onViewDetails: () => void;
}

export function CriticalIssuesAlert({ data, onViewDetails }: CriticalIssuesAlertProps) {
  const criticalIssuesCount = getCriticalIssuesCount(data);

  if (criticalIssuesCount === 0) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3 text-sm text-foreground">
        <AlertTriangle className="h-4 w-4 flex-shrink-0 text-destructive" strokeWidth={1.5} />
        <span>
          <span className="num font-medium">{criticalIssuesCount}</span> critical performance issues may significantly
          impact user experience
        </span>
      </div>
      <button
        type="button"
        onClick={onViewDetails}
        className="flex items-center gap-1.5 self-start text-sm text-neutral-300 transition-colors hover:text-foreground sm:self-auto"
      >
        View details
        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
