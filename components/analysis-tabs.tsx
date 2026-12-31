"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdvancedPerformanceCharts from "@/components/advanced-performance-charts";
import { IssuesPanel } from "@/components/issues-panel";
import { OptimizePanel } from "@/components/optimize-panel";
import ResourceAnalysis from "@/components/resource-analysis";
import ProtocolAnalysis from "@/components/protocol-analysis";
import type { Diagnosis } from "@/lib/diagnostics";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface AnalysisTabsProps {
  data: ComplexPerformanceData;
  diagnosis: Diagnosis;
  activeTab: string;
  onTabChange: (tab: string) => void;
  goTo: (tab: string, anchor?: string) => void;
}

export function AnalysisTabs({ data, diagnosis, activeTab, onTabChange, goTo }: AnalysisTabsProps) {
  const { counts, issues } = diagnosis;

  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="space-y-6">
      <div className="mobile-scroll">
        <TabsList className="h-auto w-full min-w-max justify-start gap-1 rounded-none border-b bg-transparent p-0 lg:min-w-0">
          <TabsTrigger
            value="overview"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="resources"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Resources
            <span className="num ml-2 text-xs text-muted-foreground">
              {data.wasmModules.length + data.glbFiles.length}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="protocols"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Protocols
            <span className="num ml-2 text-xs text-muted-foreground">{data.protocols.length}</span>
          </TabsTrigger>
          <TabsTrigger
            value="issues"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Issues
            {issues.length > 0 && (
              <span
                className={`num ml-2 text-xs ${counts.critical > 0 ? "text-destructive" : "text-muted-foreground"}`}
              >
                {issues.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="recommendations"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Optimize
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="overview">
        <AdvancedPerformanceCharts data={data} />
      </TabsContent>
      <TabsContent value="resources">
        <ResourceAnalysis data={data} />
      </TabsContent>
      <TabsContent value="protocols">
        <ProtocolAnalysis data={data} />
      </TabsContent>
      <TabsContent value="issues">
        <IssuesPanel diagnosis={diagnosis} onShowFix={(id) => goTo("recommendations", `fix-${id}`)} />
      </TabsContent>
      <TabsContent value="recommendations">
        <OptimizePanel diagnosis={diagnosis} onShowIssue={(id) => goTo("issues", `issue-${id}`)} />
      </TabsContent>
    </Tabs>
  );
}
