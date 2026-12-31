"use client";

import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardHeader } from "@/components/dashboard-header";
import { UploadSection } from "@/components/upload-section";
import { PerformanceStats } from "@/components/performance-stats";
import { CriticalIssuesAlert } from "@/components/critical-issues-alert";
import { ProtocolDomainOverview } from "@/components/protocol-domain-overview";
import { AnalysisTabs } from "@/components/analysis-tabs";
import { ResetSection } from "@/components/reset-section";
import { Sponsor } from "@/components/sponsor";
import { usePerformanceData } from "@/hooks/use-performance-data";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("overview");
  const { performanceData, isLoading, error, uploadProgress, handleFileUpload, handleComplexSampleData, resetData } =
    usePerformanceData();

  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <DashboardHeader performanceData={performanceData} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-8 sm:py-12">
          {!performanceData && (
            <UploadSection
              isLoading={isLoading}
              error={error}
              uploadProgress={uploadProgress}
              onFileUpload={handleFileUpload}
              onLoadSample={handleComplexSampleData}
            />
          )}

          {performanceData && (
            <div className="space-y-6">
              <PerformanceStats data={performanceData} />
              <CriticalIssuesAlert data={performanceData} onViewDetails={() => setActiveTab("issues")} />
              <ProtocolDomainOverview data={performanceData} />
              <AnalysisTabs data={performanceData} activeTab={activeTab} onTabChange={setActiveTab} />
              <ResetSection requestCount={performanceData.networkRequests.length} onReset={resetData} />
            </div>
          )}
        </main>

        <footer className="border-t">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 text-[13px] text-muted-foreground sm:px-8">
            <span className="num text-xs">Advanced Performance Analytics</span>
            <Sponsor />
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
