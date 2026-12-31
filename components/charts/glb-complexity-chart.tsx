"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Scatter, ScatterChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface GlbComplexityChartProps {
  data: any[];
}

export function GlbComplexityChart({ data }: GlbComplexityChartProps) {
  const [glbZoom, setGlbZoom] = useState(1);
  const resetGlbZoom = () => setGlbZoom(1);

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm text-neutral-100 sm:text-base">3D Model Complexity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] items-center justify-center text-neutral-400">No 3D model data available</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm text-neutral-100 sm:text-base">3D Model Complexity</CardTitle>
            <CardDescription className="text-xs text-neutral-400 sm:text-sm">
              GLB file size vs load time and complexity
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGlbZoom(Math.min(3, glbZoom * 1.2))}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ZoomIn className="h-3 w-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGlbZoom(Math.max(0.5, glbZoom / 1.2))}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ZoomOut className="h-3 w-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetGlbZoom}
              className="h-8 w-8 border-border bg-transparent p-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div style={{ width: `${100 * glbZoom}%` }}>
            <ChartContainer
              config={{
                sizeMB: { label: "Size (MB)", color: "#e5c15a" },
                loadTime: { label: "Load Time (ms)", color: "#e5484d" },
              }}
              className="h-[200px] sm:h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f22" />
                  <XAxis
                    dataKey="sizeMB"
                    name="Size (MB)"
                    stroke="#85858b"
                    fontSize={12}
                    tickFormatter={(value) => `${value.toFixed(1)}MB`}
                  />
                  <YAxis dataKey="loadTime" name="Load Time (ms)" stroke="#85858b" fontSize={12} />
                  <ChartTooltip
                    content={<ChartTooltipContent />}
                    contentStyle={{
                      backgroundColor: "#111113",
                      border: "1px solid #475569",
                      borderRadius: "8px",
                    }}
                  />
                  <Scatter dataKey="loadTime" fill="#e5c15a" />
                </ScatterChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
