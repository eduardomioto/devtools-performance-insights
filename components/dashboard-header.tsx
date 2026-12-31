import type { ComplexPerformanceData } from "@/types/profiling-type";

interface DashboardHeaderProps {
  performanceData: ComplexPerformanceData | null;
}

export function DashboardHeader({ performanceData }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
        <div className="flex items-center gap-3">
          <img src="/logo_transparent.svg" alt="" className="h-6 w-6 brightness-150 grayscale" width={24} height={24} />
          <span className="text-[15px] font-medium text-foreground">Advanced Performance Analytics</span>
        </div>

        {performanceData ? (
          <div className="num flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />
            <span>
              {performanceData.networkRequests?.length || 0} requests · {performanceData.domains?.length || 0} domains
            </span>
          </div>
        ) : (
          <span className="num hidden text-xs text-muted-foreground sm:block">Chrome DevTools · Performance</span>
        )}
      </div>
    </header>
  );
}
