"use client";

import type React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Clock, Zap, Database, Cpu, ImageIcon, Code, Wifi, Globe } from "lucide-react";

interface ComplexIssuesAnalysisProps {
  data: any;
}

interface ComplexIssue {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  category: string;
  description: string;
  impact: string;
  metric: string;
  icon: React.ReactNode;
  affectedResources: number;
  estimatedSavings: string;
}

export default function ComplexIssuesAnalysis({ data }: ComplexIssuesAnalysisProps) {
  // Fixed: Added null safety for all data access
  const safeData = {
    wasmModules: data?.wasmModules || [],
    glbFiles: data?.glbFiles || [],
    networkRequests: data?.networkRequests || [],
    domains: data?.domains || [],
    protocols: data?.protocols || [],
  };

  const complexIssues: ComplexIssue[] = [
    {
      id: "1",
      title: "WASM Compilation Bottleneck",
      severity: "critical",
      category: "WebAssembly",
      description: "Large WASM modules causing significant compilation delays on main thread",
      impact: "Blocks main thread for 180ms+ during compilation phase",
      metric: `${safeData.wasmModules.filter((m: any) => m?.compileTime > 100).length} modules affected`,
      icon: <Cpu className="h-4 w-4" />,
      affectedResources: safeData.wasmModules.length,
      estimatedSavings: "~400ms FCP improvement",
    },
    {
      id: "2",
      title: "Massive 3D Model Loading",
      severity: "critical",
      category: "3D Graphics",
      description: "GLB files exceeding 20MB causing memory pressure and long load times",
      impact: "Increases LCP by 2.8s and causes memory spikes up to 95MB",
      metric: `${safeData.glbFiles.filter((f: any) => f?.size > 20000000).length} large models`,
      icon: <ImageIcon className="h-4 w-4" />,
      affectedResources: safeData.glbFiles.length,
      estimatedSavings: "~2.2s LCP improvement",
    },
    {
      id: "3",
      title: "HTTP/1.1 Legacy Requests",
      severity: "high",
      category: "Network Protocol",
      description: "Critical resources still using HTTP/1.1 with connection limits",
      impact: "Head-of-line blocking and connection queue delays",
      metric: `${safeData.networkRequests.filter((r: any) => r?.protocol === "http/1.1").length} legacy requests`,
      icon: <Wifi className="h-4 w-4" />,
      affectedResources: safeData.networkRequests.filter((r: any) => r?.protocol === "http/1.1").length,
      estimatedSavings: "~300ms network improvement",
    },
    {
      id: "4",
      title: "Request Waterfall Cascade",
      severity: "high",
      category: "Network",
      description: `${safeData.networkRequests.length} requests creating complex dependency chains and network congestion`,
      impact: "Network queue saturation and increased connection overhead",
      metric: `${safeData.networkRequests.length} total requests`,
      icon: <Globe className="h-4 w-4" />,
      affectedResources: safeData.networkRequests.length,
      estimatedSavings: "~500ms total load time",
    },
    {
      id: "5",
      title: "Cross-Domain Resource Scatter",
      severity: "high",
      category: "DNS/Connection",
      description: `Resources spread across ${safeData.domains.length} domains causing DNS lookup and connection overhead`,
      impact: "Additional DNS resolution time and connection establishment delays",
      metric: `${safeData.domains.length} domains`,
      icon: <Database className="h-4 w-4" />,
      affectedResources: safeData.domains.length,
      estimatedSavings: "~200ms DNS/connection time",
    },
    {
      id: "6",
      title: "WASM Memory Pressure",
      severity: "medium",
      category: "Memory",
      description: "WASM modules consuming excessive memory",
      impact: "Potential memory pressure on low-end devices",
      metric: `${(safeData.wasmModules.reduce((acc: number, m: any) => acc + (m?.memoryUsage || 0), 0) / 1024 / 1024).toFixed(0)}MB memory`,
      icon: <Zap className="h-4 w-4" />,
      affectedResources: safeData.wasmModules.length,
      estimatedSavings: "~15MB memory reduction",
    },
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "destructive";
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "default";
    }
  };

  const getSeverityScore = (severity: string) => {
    switch (severity) {
      case "critical":
        return 100;
      case "high":
        return 80;
      case "medium":
        return 50;
      case "low":
        return 25;
      default:
        return 0;
    }
  };

  const getSeverityBgColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-white/[0.02] border-border";
      case "high":
        return "bg-white/[0.02] border-border";
      case "medium":
        return "bg-white/[0.02] border-border";
      case "low":
        return "bg-white/[0.03] border-border";
      default:
        return "bg-neutral-900/20 border-neutral-800";
    }
  };

  const categoryStats = complexIssues.reduce(
    (acc, issue) => {
      acc[issue.category] = (acc[issue.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const severityStats = complexIssues.reduce(
    (acc, issue) => {
      acc[issue.severity] = (acc[issue.severity] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const criticalIssues = complexIssues.filter((i) => i.severity === "critical");
  const highIssues = complexIssues.filter((i) => i.severity === "high");
  const mediumIssues = complexIssues.filter((i) => i.severity === "medium");
  const lowIssues = complexIssues.filter((i) => i.severity === "low");

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Critical Issues Alert */}
      {criticalIssues.length > 0 && (
        <Card className="border-border bg-white/[0.02]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-5 w-5" />
              Critical Performance Issues Detected
            </CardTitle>
            <CardDescription className="text-neutral-300">
              {criticalIssues.length} critical issues requiring immediate attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {criticalIssues.map((issue) => (
                <div key={issue.id} className="rounded-lg bg-white/[0.02] p-3">
                  <div className="mb-2 flex items-center space-x-2">
                    {issue.icon}
                    <h4 className="font-medium text-neutral-300">{issue.title}</h4>
                  </div>
                  <p className="text-sm text-neutral-300">{issue.estimatedSavings}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        <Card className="border-border bg-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-center">
              <div className="text-xl font-medium text-red-400 sm:text-2xl">{severityStats.critical || 0}</div>
              <div className="text-xs text-neutral-400 sm:text-sm">Critical Issues</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-center">
              <div className="text-xl font-medium text-orange-400 sm:text-2xl">{severityStats.high || 0}</div>
              <div className="text-xs text-neutral-400 sm:text-sm">High Priority</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-center">
              <div className="text-xl font-medium text-yellow-400 sm:text-2xl">{severityStats.medium || 0}</div>
              <div className="text-xs text-neutral-400 sm:text-sm">Medium Priority</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-center">
              <div className="text-xl font-medium text-neutral-200 sm:text-2xl">{severityStats.low || 0}</div>
              <div className="text-xs text-neutral-400 sm:text-sm">Low Priority</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issues by Category */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-neutral-100">Issues by Category</CardTitle>
          <CardDescription className="text-neutral-400">
            Distribution of performance issues across different system components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(categoryStats).map(([category, count]) => (
              <div key={category} className="flex items-center justify-between rounded-lg bg-white/[0.03] p-3">
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-neutral-100">{category}</span>
                  <Badge variant="outline" className="border-border text-neutral-300">
                    {count}
                  </Badge>
                </div>
                <Progress value={(count / complexIssues.length) * 100} className="w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Issues Analysis */}
      <Tabs defaultValue="all" className="space-y-4">
        {/* Fixed: Mobile scroll and responsive layout */}
        <div className="overflow-x-auto">
          <TabsList className="grid w-full min-w-fit grid-cols-2 border-border bg-card lg:grid-cols-5">
            <TabsTrigger
              value="all"
              className="whitespace-nowrap text-xs data-[state=active]:bg-neutral-700 sm:text-sm"
            >
              All Issues
            </TabsTrigger>
            <TabsTrigger
              value="critical"
              className="whitespace-nowrap text-xs data-[state=active]:bg-neutral-700 sm:text-sm"
            >
              Critical
            </TabsTrigger>
            <TabsTrigger
              value="high"
              className="whitespace-nowrap text-xs data-[state=active]:bg-neutral-700 sm:text-sm"
            >
              High
            </TabsTrigger>
            <TabsTrigger
              value="medium"
              className="whitespace-nowrap text-xs data-[state=active]:bg-neutral-700 sm:text-sm"
            >
              Medium
            </TabsTrigger>
            <TabsTrigger
              value="low"
              className="whitespace-nowrap text-xs data-[state=active]:bg-neutral-700 sm:text-sm"
            >
              Low
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all">
          <IssuesList issues={complexIssues} />
        </TabsContent>
        <TabsContent value="critical">
          <IssuesList issues={criticalIssues} />
        </TabsContent>
        <TabsContent value="high">
          <IssuesList issues={highIssues} />
        </TabsContent>
        <TabsContent value="medium">
          <IssuesList issues={mediumIssues} />
        </TabsContent>
        <TabsContent value="low">
          <IssuesList issues={lowIssues} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function IssuesList({ issues }: { issues: ComplexIssue[] }) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "destructive";
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "default";
    }
  };

  const getSeverityScore = (severity: string) => {
    switch (severity) {
      case "critical":
        return 100;
      case "high":
        return 80;
      case "medium":
        return 50;
      case "low":
        return 25;
      default:
        return 0;
    }
  };

  const getSeverityBgColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-white/[0.02] border-border";
      case "high":
        return "bg-white/[0.02] border-border";
      case "medium":
        return "bg-white/[0.02] border-border";
      case "low":
        return "bg-white/[0.03] border-border";
      default:
        return "bg-neutral-900/20 border-neutral-800";
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-neutral-100">Detailed Issues Analysis</CardTitle>
        <CardDescription className="text-neutral-400">
          {issues.length} issues with comprehensive impact assessment and optimization potential
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {issues.map((issue) => (
            <div key={issue.id} className={`space-y-3 rounded-lg border p-4 ${getSeverityBgColor(issue.severity)}`}>
              <div className="flex items-start justify-between">
                <div className="flex flex-1 items-center space-x-2">
                  {issue.icon}
                  <div className="flex-1">
                    <h3 className="font-semibold text-neutral-100">{issue.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant={getSeverityColor(issue.severity) as any} className="text-xs">
                        {issue.severity.toUpperCase()}
                      </Badge>
                      <Badge variant="outline" className="border-border text-xs text-neutral-300">
                        {issue.category}
                      </Badge>
                      <span className="text-xs text-neutral-400">{issue.metric}</span>
                    </div>
                  </div>
                </div>
                <div className="ml-4 text-right">
                  <div className="text-sm font-medium text-neutral-100">{issue.estimatedSavings}</div>
                  <Progress value={getSeverityScore(issue.severity)} className="mt-1 w-20" />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-neutral-300">{issue.description}</p>
                <div
                  className={`rounded border p-3 ${
                    issue.severity === "critical"
                      ? "border-border bg-white/[0.02]"
                      : issue.severity === "high"
                        ? "border-border bg-white/[0.02]"
                        : issue.severity === "medium"
                          ? "border-border bg-white/[0.02]"
                          : "border-border bg-white/[0.03]"
                  }`}
                >
                  <p className="mb-1 text-sm font-medium">
                    <strong>Performance Impact:</strong>
                  </p>
                  <p className="text-sm">{issue.impact}</p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-neutral-400">
                <span>Affected Resources: {issue.affectedResources}</span>
                <span>Optimization Potential: {issue.estimatedSavings}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
