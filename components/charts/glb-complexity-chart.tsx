"use client";

import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { TipRows } from "@/components/charts/hover-tip";
import { chart } from "@/lib/chart-theme";
import { formatBytes, formatCount, formatMs, formatMsTick } from "@/lib/format";
import type { GLBFile } from "@/types/profiling-type";

/** Files above 20 MB count as critical issues. */
const HEAVY_MB = 20;

interface Point {
  name: string;
  sizeMB: number;
  loadTime: number;
  vertices: number;
  textures: number;
  materials: number;
  heavy: boolean;
}

/** Size vs load time, one dot per model. Heavy files are the emphasised series. */
export function GlbComplexityChart({ files }: { files: GLBFile[] }) {
  if (files.length === 0) {
    return (
      <ChartCard title="3D models" description="No GLB or glTF files in this profile.">
        <div className="py-6" />
      </ChartCard>
    );
  }

  const points: Point[] = files.map((f) => ({
    name: f.name,
    sizeMB: f.size / 1024 / 1024,
    loadTime: f.loadTime,
    vertices: f.vertices,
    textures: f.textures,
    materials: f.materials,
    heavy: f.size / 1024 / 1024 > HEAVY_MB,
  }));
  const heavy = points.filter((p) => p.heavy);
  const light = points.filter((p) => !p.heavy);
  const maxMB = Math.max(...points.map((p) => p.sizeMB));

  return (
    <ChartCard
      title="3D models"
      description="Each dot is a GLB file: its size against how long it took to load."
      meta={
        heavy.length > 0 ? (
          <span>
            <span className="num text-foreground">{heavy.length}</span> over {HEAVY_MB} MB
          </span>
        ) : undefined
      }
      legend={
        <>
          <LegendItem shape="dot" color={chart.contextLight} label={`Up to ${HEAVY_MB} MB`} />
          <LegendItem shape="dot" color={chart.accent} label={`Over ${HEAVY_MB} MB (critical)`} />
        </>
      }
      table={
        <DataTable
          caption="3D models"
          columns={[
            { label: "File" },
            { label: "Size", align: "right" },
            { label: "Load time", align: "right" },
            { label: "Vertices", align: "right" },
            { label: "Textures", align: "right" },
            { label: "Materials", align: "right" },
          ]}
          rows={[...files]
            .sort((a, b) => b.size - a.size)
            .map((f) => [
              f.name,
              formatBytes(f.size),
              formatMs(f.loadTime),
              f.vertices ? formatCount(f.vertices) : "–",
              f.textures || "–",
              f.materials || "–",
            ])}
        />
      }
    >
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 12, bottom: 20, left: 4 }}>
            <CartesianGrid stroke={chart.grid} vertical={false} />
            <XAxis
              type="number"
              dataKey="sizeMB"
              domain={[0, Math.ceil(Math.max(maxMB, HEAVY_MB) / 5) * 5]}
              tickFormatter={(v: number) => `${v} MB`}
              stroke={chart.axis}
              tick={{ fill: chart.tick, fontSize: 11 }}
              tickLine={false}
              label={{ value: "File size", position: "insideBottom", offset: -14, fill: chart.tick, fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="loadTime"
              tickFormatter={(v: number) => formatMsTick(v)}
              stroke="transparent"
              tick={{ fill: chart.tick, fontSize: 11 }}
              tickLine={false}
              width={52}
            />
            <ReferenceLine
              x={HEAVY_MB}
              stroke={chart.contextLight}
              strokeDasharray="3 3"
              label={{ value: `${HEAVY_MB} MB`, position: "insideTopRight", fill: chart.tick, fontSize: 11 }}
            />
            <Tooltip
              cursor={false}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const p = active && payload?.[0]?.payload ? (payload[0].payload as Point) : null;
                if (!p) return null;
                return (
                  <div className="rounded-lg border bg-[#141416] px-3 py-2 text-xs shadow-xl">
                    <TipRows
                      title={p.name}
                      rows={[
                        { label: "load time", value: formatMs(p.loadTime) },
                        { label: "size", value: `${p.sizeMB.toFixed(1)} MB` },
                        ...(p.vertices
                          ? [
                              { label: "vertices", value: formatCount(p.vertices) },
                              { label: "textures · materials", value: `${p.textures} · ${p.materials}` },
                            ]
                          : []),
                      ]}
                    />
                  </div>
                );
              }}
            />
            <Scatter data={light} fill={chart.contextLight} shape={<Dot />} isAnimationActive={false} />
            <Scatter data={heavy} fill={chart.accent} shape={<Dot />} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** 8px dot with a 2px surface ring so overlapping files stay readable. */
function Dot(props: { cx?: number; cy?: number; fill?: string }) {
  const { cx, cy, fill } = props;
  if (cx === undefined || cy === undefined) return null;
  return <circle cx={cx} cy={cy} r={4.5} fill={fill} stroke={chart.surface} strokeWidth={2} />;
}
