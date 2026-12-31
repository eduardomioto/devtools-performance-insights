"use client";

import { AlertTriangle } from "lucide-react";
import { ChartCard, DataTable, LegendItem } from "@/components/charts/chart-card";
import { RankedBars } from "@/components/charts/ranked-bars";
import { chart } from "@/lib/chart-theme";
import { fileNameFromUrl, formatBytes, formatCount, formatMs, formatPercent, formatShare } from "@/lib/format";
import type { ComplexPerformanceData } from "@/types/profiling-type";

const SLOW_MS = 1000;
const SLOW_COMPILE_MS = 100;
const HEAVY_GLB = 20 * 1024 * 1024;

function Flag({ label }: { label: string }) {
  return <AlertTriangle className="ml-1.5 inline h-3.5 w-3.5 text-[#f5c451]" strokeWidth={1.5} aria-label={label} />;
}

export default function ResourceAnalysis({ data }: { data: ComplexPerformanceData }) {
  const requests = data.networkRequests;
  const totalBytes = requests.reduce((s, r) => s + r.size, 0) || 1;

  const types = Object.values(
    requests.reduce<Record<string, { type: string; count: number; bytes: number; time: number }>>((acc, r) => {
      const t = (acc[r.type] ??= { type: r.type, count: 0, bytes: 0, time: 0 });
      t.count += 1;
      t.bytes += r.size;
      t.time += r.duration;
      return acc;
    }, {})
  ).sort((a, b) => b.bytes - a.bytes);

  const largest = [...requests].sort((a, b) => b.size - a.size).slice(0, 10);
  const slowest = [...requests].sort((a, b) => b.duration - a.duration).slice(0, 10);
  const wasm = [...data.wasmModules].sort((a, b) => b.compileTime - a.compileTime);
  const glb = [...data.glbFiles].sort((a, b) => b.size - a.size);

  return (
    <div className="space-y-4 sm:space-y-6">
      <ChartCard
        title="Bytes by resource type"
        description="Where the transferred bytes went, largest share first."
        meta={
          <span>
            <span className="num text-foreground">{formatBytes(totalBytes)}</span> in {formatCount(requests.length)}{" "}
            requests
          </span>
        }
        table={
          <DataTable
            caption="Bytes by resource type"
            columns={[
              { label: "Type" },
              { label: "Requests", align: "right" },
              { label: "Transferred", align: "right" },
              { label: "Share", align: "right" },
              { label: "Avg duration", align: "right" },
            ]}
            rows={types.map((t) => [
              <span key="t" className="capitalize">
                {t.type}
              </span>,
              formatCount(t.count),
              formatBytes(t.bytes),
              formatPercent(t.bytes / totalBytes, 1),
              formatMs(t.time / t.count),
            ])}
          />
        }
      >
        <div className="grid gap-x-10 md:grid-cols-2">
          <RankedBars
            accentAll
            max={types[0]?.bytes}
            rows={types.slice(0, Math.ceil(types.length / 2)).map((t) => ({
              key: t.type,
              label: t.type,
              value: t.bytes,
              display: `${formatBytes(t.bytes)} · ${formatShare(t.bytes / totalBytes)}`,
              detail: `${formatCount(t.count)} requests · ${formatMs(t.time / t.count)} average`,
            }))}
          />
          <div className="mt-2.5 md:mt-0">
            <RankedBars
              accentAll
              max={types[0]?.bytes}
              rows={types.slice(Math.ceil(types.length / 2)).map((t) => ({
                key: t.type,
                label: t.type,
                value: t.bytes,
                display: `${formatBytes(t.bytes)} · ${formatShare(t.bytes / totalBytes)}`,
                detail: `${formatCount(t.count)} requests · ${formatMs(t.time / t.count)} average`,
              }))}
            />
          </div>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        <ChartCard title="Largest requests" description="Top 10 by bytes transferred.">
          <RankedBars
            accentAll
            rows={largest.map((r, i) => ({
              key: `${r.url}-${i}`,
              label: fileNameFromUrl(r.url),
              title: r.url,
              value: r.size,
              display: formatBytes(r.size),
              detail: `${r.type} · ${r.domain} · ${formatMs(r.duration)}`,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Slowest requests"
          description="Top 10 by duration."
          legend={
            <>
              <LegendItem color={chart.contextLight} label="Up to 1 s" />
              <LegendItem color={chart.accent} label="Slower than 1 s" />
            </>
          }
        >
          <RankedBars
            rows={slowest.map((r, i) => ({
              key: `${r.url}-${i}`,
              label: fileNameFromUrl(r.url),
              title: r.url,
              value: r.duration,
              display: formatMs(r.duration),
              detail: `${r.type} · ${r.domain} · ${formatBytes(r.size)}`,
              emphasis: r.duration > SLOW_MS,
            }))}
          />
        </ChartCard>
      </div>

      {wasm.length > 0 && (
        <ChartCard
          title="WebAssembly modules"
          description={`Sorted by compile time. Modules compiling for more than ${SLOW_COMPILE_MS} ms are flagged: 1 point off the score each, 2 above 200 ms.`}
        >
          <DataTable
            caption="WebAssembly modules"
            columns={[
              { label: "Module" },
              { label: "Size", align: "right" },
              { label: "Download", align: "right" },
              { label: "Compile", align: "right" },
              { label: "Instantiate", align: "right" },
              { label: "Memory", align: "right" },
            ]}
            rows={wasm.map((m) => [
              <span key="n">
                {m.name}
                {m.compileTime > SLOW_COMPILE_MS && <Flag label={`Compile over ${SLOW_COMPILE_MS} ms`} />}
              </span>,
              formatBytes(m.size),
              formatMs(m.loadTime),
              formatMs(m.compileTime),
              formatMs(m.instantiateTime),
              m.memoryUsage ? formatBytes(m.memoryUsage) : "–",
            ])}
          />
        </ChartCard>
      )}

      {glb.length > 0 && (
        <ChartCard
          title="3D models"
          description="Sorted by size. Files over 20 MB are flagged as critical. Each file over 1 MB takes 1 point off the score, 3 over 20 MB. Geometry counts appear only when the loader traced them."
        >
          <div className="max-h-[480px] overflow-y-auto">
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
              rows={glb.map((f) => [
                <span key="n">
                  {f.name}
                  {f.size > HEAVY_GLB && <Flag label="Over 20 MB" />}
                </span>,
                formatBytes(f.size),
                formatMs(f.loadTime),
                f.vertices ? formatCount(f.vertices) : "–",
                f.textures ? formatCount(f.textures) : "–",
                f.materials ? formatCount(f.materials) : "–",
              ])}
            />
          </div>
        </ChartCard>
      )}
    </div>
  );
}
