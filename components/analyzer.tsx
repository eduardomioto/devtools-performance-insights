"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardHeader } from "@/components/dashboard-header";
import { UploadSection } from "@/components/upload-section";
import { PerformanceStats } from "@/components/performance-stats";
import { CriticalIssuesAlert } from "@/components/critical-issues-alert";
import { AnalysisTabs } from "@/components/analysis-tabs";
import { ResetSection } from "@/components/reset-section";
import { ReportBar } from "@/components/report-bar";
import { WebVitalsPanel } from "@/components/web-vitals-panel";
import { ComparePanel } from "@/components/compare-panel";
import { SharedReportView } from "@/components/shared-report-view";
import { compareProfiles, profileLabel, type ProfileComparison } from "@/lib/compare";
import { diagnose } from "@/lib/diagnostics";
import { EXTENSION_READY_TYPE, ExtensionTransferReceiver } from "@/lib/extension-bridge";
import {
  decodeSharedComparison,
  decodeSharedReport,
  isSharedComparisonHash,
  isSharedHash,
  isSharedReportHash,
  sharedComparisonToProfileComparison,
  type SharedReport,
} from "@/lib/share";
import { siteName } from "@/lib/site";
import { Sponsor } from "@/components/sponsor";
import { usePerformanceData } from "@/hooks/use-performance-data";
import { cn } from "@/lib/utils";

type CompareView = "compare" | "before" | "after";

export function Analyzer() {
  const [activeTab, setActiveTab] = useState("overview");
  const [compareView, setCompareView] = useState<CompareView>("compare");
  const [sharedReport, setSharedReport] = useState<SharedReport | null>(null);
  const [sharedComparison, setSharedComparison] = useState<ProfileComparison | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [extensionLoading, setExtensionLoading] = useState(false);
  const [extensionProgress, setExtensionProgress] = useState(0);
  const [extensionError, setExtensionError] = useState<string | null>(null);
  const compareInputRef = useRef<HTMLInputElement | null>(null);

  const {
    performanceData,
    isLoading,
    error,
    uploadProgress,
    uploadPhase,
    compareData,
    isComparing,
    compareError,
    compareProgress,
    comparePhase,
    analyzeFile,
    analyzePair,
    swapCompare,
    clearCompare,
    handleFileUpload,
    handleCompareUpload,
    handleComplexSampleData,
    resetData,
  } = usePerformanceData();

  useEffect(() => {
    let cancelled = false;
    const readHash = async () => {
      const hash = window.location.hash;
      if (!isSharedHash(hash)) {
        if (!cancelled) {
          setSharedReport(null);
          setSharedComparison(null);
          setShareError(null);
        }
        return;
      }
      if (isSharedReportHash(hash)) {
        const decoded = await decodeSharedReport(hash);
        if (cancelled) return;
        if (decoded) {
          setSharedReport(decoded);
          setSharedComparison(null);
          setShareError(null);
        } else {
          setSharedReport(null);
          setSharedComparison(null);
          setShareError("This shared report link is invalid or incomplete.");
        }
        return;
      }
      if (isSharedComparisonHash(hash)) {
        const decoded = await decodeSharedComparison(hash);
        if (cancelled) return;
        if (decoded) {
          setSharedComparison(sharedComparisonToProfileComparison(decoded));
          setSharedReport(null);
          setShareError(null);
        } else {
          setSharedReport(null);
          setSharedComparison(null);
          setShareError("This shared comparison link is invalid or incomplete.");
        }
      }
    };
    void readHash();
    const onHashChange = () => void readHash();
    window.addEventListener("hashchange", onHashChange);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  useEffect(() => {
    const receiver = new ExtensionTransferReceiver();
    const clearExtensionParams = () => {
      const url = new URL(window.location.href);
      if (url.searchParams.has("source") || url.searchParams.has("transfer")) {
        url.searchParams.delete("source");
        url.searchParams.delete("transfer");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const outcome = receiver.receive(event.data);
      if (outcome.kind === "ignored") return;
      if (outcome.kind === "progress") {
        setExtensionLoading(true);
        setExtensionError(null);
        setExtensionProgress(Math.round(outcome.fraction * 100));
        return;
      }
      setExtensionLoading(false);
      setExtensionProgress(0);
      clearExtensionParams();
      if (outcome.kind === "error") {
        setExtensionError(outcome.message);
        return;
      }
      setExtensionError(null);
      setSharedReport(null);
      setSharedComparison(null);
      setShareError(null);
      setCompareView("compare");
      if (outcome.kind === "compare") {
        analyzePair(outcome.before, outcome.after);
      } else {
        analyzeFile(outcome.file);
      }
    };

    window.addEventListener("message", onMessage);
    // Tell the extension content script (if present) that the analyzer is mounted and ready.
    window.postMessage({ type: EXTENSION_READY_TYPE }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      receiver.reset();
    };
  }, [analyzeFile, analyzePair]);

  const displayedData = performanceData && compareData && compareView === "after" ? compareData : performanceData;

  const diagnosis = useMemo(() => (displayedData ? diagnose(displayedData) : null), [displayedData]);
  const comparison = useMemo(
    () => (performanceData && compareData ? compareProfiles(performanceData, compareData) : null),
    [performanceData, compareData]
  );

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

  const clearShareHash = useCallback(() => {
    setSharedReport(null);
    setSharedComparison(null);
    setShareError(null);
    if (isSharedHash(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const reset = () => {
    resetData();
    clearShareHash();
    setExtensionLoading(false);
    setExtensionProgress(0);
    setExtensionError(null);
    setActiveTab("overview");
    setCompareView("compare");
  };

  const triggerComparePicker = () => {
    compareInputRef.current?.click();
  };

  const onCompareFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setCompareView("compare");
    handleCompareUpload(event);
  };

  const onComparePair = (before: File | "sample", after: File) => {
    setCompareView("compare");
    analyzePair(before, after);
  };

  const wide = Boolean(performanceData || sharedReport || sharedComparison);

  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <DashboardHeader performanceData={displayedData} />

        <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-8 ${wide ? "" : "max-w-[1440px] sm:py-12"}`}>
          {!performanceData && !sharedReport && !sharedComparison && (
            <UploadSection
              isLoading={isLoading || extensionLoading}
              error={error ?? extensionError ?? shareError}
              uploadProgress={extensionLoading ? extensionProgress : uploadProgress}
              uploadPhase={extensionLoading ? "reading" : uploadPhase}
              onFileUpload={handleFileUpload}
              onFileDrop={analyzeFile}
              onComparePair={onComparePair}
              onLoadSample={handleComplexSampleData}
            />
          )}

          {!performanceData && sharedReport && <SharedReportView report={sharedReport} onAnalyzeOwn={clearShareHash} />}

          {!performanceData && !sharedReport && sharedComparison && (
            <ComparePanel comparison={sharedComparison} sharedMode onClose={clearShareHash} />
          )}

          {performanceData && displayedData && diagnosis && (
            <div className="space-y-6">
              <h1 className="sr-only">Performance profile analysis</h1>

              <input
                ref={compareInputRef}
                id="compare-upload"
                type="file"
                accept=".json,.gz,application/json,application/gzip"
                onChange={onCompareFileChange}
                disabled={isComparing}
                className="hidden"
                aria-label="Upload second profile for comparison"
              />

              {comparison && (
                <div className="flex flex-wrap items-center gap-2 border-b pb-4">
                  <div
                    role="tablist"
                    aria-label="Comparison view"
                    className="inline-flex max-w-full flex-wrap rounded-lg border p-0.5 text-xs"
                  >
                    {(
                      [
                        { key: "compare", label: "Comparison" },
                        { key: "before", label: `Before: ${profileLabel(performanceData)}` },
                        { key: "after", label: `After: ${profileLabel(compareData!)}` },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={compareView === item.key}
                        onClick={() => setCompareView(item.key)}
                        className={cn(
                          "max-w-[10.5rem] truncate rounded-md px-3 py-1.5 transition-colors sm:max-w-[15rem]",
                          compareView === item.key
                            ? "bg-white/[0.08] text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                        title={item.label}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {comparison && compareView === "compare" ? (
                <ComparePanel
                  comparison={comparison}
                  onSwap={swapCompare}
                  onReplaceAfter={triggerComparePicker}
                  isComparing={isComparing}
                  compareProgress={compareProgress}
                  comparePhase={comparePhase}
                  compareError={compareError}
                  onClose={() => {
                    clearCompare();
                    setCompareView("compare");
                  }}
                />
              ) : (
                <>
                  <ReportBar
                    data={displayedData}
                    onReset={reset}
                    onCompare={comparison ? undefined : triggerComparePicker}
                    isComparing={isComparing}
                    compareProgress={compareProgress}
                    comparePhase={comparePhase}
                    compareError={compareError}
                  />
                  <PerformanceStats data={displayedData} diagnosis={diagnosis} />
                  <WebVitalsPanel vitals={displayedData.vitals} />
                  <CriticalIssuesAlert
                    diagnosis={diagnosis}
                    onViewDetails={(id) => goTo("issues", id && `issue-${id}`)}
                  />
                  <AnalysisTabs
                    data={displayedData}
                    diagnosis={diagnosis}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    goTo={goTo}
                  />
                  <ResetSection requestCount={displayedData.networkRequests.length} onReset={reset} />
                </>
              )}
            </div>
          )}
        </main>

        <footer className="border-t">
          <div
            className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 text-[13px] text-muted-foreground sm:px-8 ${wide ? "" : "max-w-[1440px]"}`}
          >
            <span className="num text-xs">{siteName}</span>
            <Sponsor />
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
