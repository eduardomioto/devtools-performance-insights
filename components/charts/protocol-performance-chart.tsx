"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ProtocolPerformanceChartProps {
  data: any[];
}

export function ProtocolPerformanceChart({ data }: ProtocolPerformanceChartProps) {
  const [protocolZoom, setProtocolZoom] = useState(1);
  const resetProtocolZoom = () => setProtocolZoom(1);

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm text-neutral-100 sm:text-base">Protocol Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] items-center justify-center text-neutral-400">No protocol data available</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm text-neutral-100 sm:text-base">Protocol Performance</CardTitle>
            <CardDescription className="text-xs text-neutral-400 sm:text-sm">
              HTTP/1.1 vs HTTP/2 vs HTTP/3 comparison
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setProtocolZoom(Math.min(3, protocolZoom * 1.2))}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ZoomIn className="h-3 w-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setProtocolZoom(Math.max(0.5, protocolZoom / 1.2))}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ZoomOut className="h-3 w-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetProtocolZoom}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div style={{ width: `${100 * protocolZoom}%` }}>
            <ChartContainer
              config={{
                requests: { label: "Requests", color: "#f5a524" },
                avgLatency: { label: "Avg Latency (ms)", color: "#e5484d" },
              }}
              className="h-[200px] sm:h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f22" />
                  <XAxis dataKey="protocol" stroke="#85858b" fontSize={12} />
                  <YAxis stroke="#85858b" fontSize={12} />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    contentStyle={{
                      backgroundColor: "#111113",
                      border: "1px solid #475569",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="requests" fill="#f5a524" />
                  <Bar dataKey="avgLatency" fill="#5a5a60" />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
