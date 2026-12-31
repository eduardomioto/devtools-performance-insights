"use client";

import { useCallback, useMemo, useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardHeader } from "@/components/dashboard-header";
import { UploadSection } from "@/components/upload-section";
import { PerformanceStats } from "@/components/performance-stats";
import { CriticalIssuesAlert } from "@/components/critical-issues-alert";
import { AnalysisTabs } from "@/components/analysis-tabs";
import { ResetSection } from "@/components/reset-section";
import { ReportBar } from "@/components/report-bar";
import { WebVitalsPanel } from "@/components/web-vitals-panel";
import { diagnose } from "@/lib/diagnostics";
import { Sponsor } from "@/components/sponsor";
import { usePerformanceData } from "@/hooks/use-performance-data";

export function Analyzer() {
  const [activeTab, setActiveTab] = useState("overview");
  const {
    performanceData,
    isLoading,
    error,
    uploadProgress,
    uploadPhase,
    analyzeFile,
    handleFileUpload,
    handleComplexSampleData,
    resetData,
  } = usePerformanceData();
  const diagnosis = useMemo(() => (performanceData ? diagnose(performanceData) : null), [performanceData]);

  /** Switch tab, then scroll to an element inside it once it has rendered. */
  const goTo = useCallback((tab: string, anchor?: string) => {
    setActiveTab(tab);
    if (anchor) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" })
        )
      );
    }
  }, []);

  const reset = () => {
    resetData();
    setActiveTab("overview");
  };

  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <DashboardHeader performanceData={performanceData} />

        <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-8 ${performanceData ? "" : "max-w-[1440px] sm:py-12"}`}>
          {!performanceData && (
            <UploadSection
              isLoading={isLoading}
              error={error}
              uploadProgress={uploadProgress}
              uploadPhase={uploadPhase}
              onFileUpload={handleFileUpload}
              onFileDrop={analyzeFile}
              onLoadSample={handleComplexSampleData}
            />
          )}

          {performanceData && diagnosis && (
            <div className="space-y-6">
              <h1 className="sr-only">Performance profile analysis</h1>
              <ReportBar data={performanceData} onReset={reset} />
              <PerformanceStats data={performanceData} diagnosis={diagnosis} />
              <WebVitalsPanel vitals={performanceData.vitals} />
              <CriticalIssuesAlert diagnosis={diagnosis} onViewDetails={(id) => goTo("issues", id && `issue-${id}`)} />
              <AnalysisTabs
                data={performanceData}
                diagnosis={diagnosis}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                goTo={goTo}
              />
              <ResetSection requestCount={performanceData.networkRequests.length} onReset={reset} />
            </div>
          )}
        </main>

        <footer className="border-t">
          <div
            className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 text-[13px] text-muted-foreground sm:px-8 ${performanceData ? "" : "max-w-[1440px]"}`}
          >
            <span className="num text-xs">Advanced Performance Analytics</span>
            <Sponsor />
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
