"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdvancedPerformanceCharts from "@/components/advanced-performance-charts";
import ComplexIssuesAnalysis from "@/components/complex-issues-analysis";
import AdvancedRecommendations from "@/components/advanced-recommendations";
import ResourceAnalysis from "@/components/resource-analysis";
import ProtocolAnalysis from "@/components/protocol-analysis";
import { getCriticalIssuesCount } from "@/lib/performance-utils";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface AnalysisTabsProps {
  data: ComplexPerformanceData;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function AnalysisTabs({ data, activeTab, onTabChange }: AnalysisTabsProps) {
  const criticalIssuesCount = getCriticalIssuesCount(data);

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
            value="charts"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Charts
          </TabsTrigger>
          <TabsTrigger
            value="issues"
            className="relative -mb-px h-10 rounded-none border-b-2 border-transparent px-3 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
          >
            Issues
            {criticalIssuesCount > 0 && (
              <span className="num ml-2 text-xs text-destructive">{criticalIssuesCount}</span>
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
      <TabsContent value="charts">
        <AdvancedPerformanceCharts data={data} />
      </TabsContent>
      <TabsContent value="issues">
        <ComplexIssuesAnalysis data={data} />
      </TabsContent>
      <TabsContent value="recommendations">
        <AdvancedRecommendations data={data} />
      </TabsContent>
    </Tabs>
  );
}
