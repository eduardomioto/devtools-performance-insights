"use client";

import { useState } from "react";
import { Check, Copy, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes, formatMs } from "@/lib/format";
import { buildJsonReport, buildMarkdownReport, reportFileName } from "@/lib/report";
import type { ComplexPerformanceData } from "@/types/profiling-type";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** What was analysed, and the exports. Reports are built in the browser; nothing is uploaded. */
export function ReportBar({ data, onReset }: { data: ComplexPerformanceData; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  const { source } = data;
  const label = source.kind === "sample" ? "Sample profile" : (source.fileName ?? "Uploaded profile");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="num min-w-0 truncate text-xs text-muted-foreground">
        <span className="text-foreground">{label}</span>
        {source.fileSize ? ` · ${formatBytes(source.fileSize)}` : ""} · {formatMs(data.timeline.durationMs)} recorded ·
        analysed in your browser
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="h-8 rounded-[8px] border"
          onClick={() =>
            void navigator.clipboard?.writeText(buildMarkdownReport(data)).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            })
          }
        >
          {copied ? (
            <Check className="mr-1.5 h-3.5 w-3.5" />
          ) : (
            <Copy className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
          )}
          {copied ? "Copied" : "Copy report"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="h-8 rounded-[8px] border"
          onClick={() => download(reportFileName(data, "md"), buildMarkdownReport(data), "text/markdown")}
        >
          <Download className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
          Markdown
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="h-8 rounded-[8px] border"
          onClick={() =>
            download(reportFileName(data, "json"), JSON.stringify(buildJsonReport(data), null, 2), "application/json")
          }
        >
          <Download className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
          JSON
        </Button>
        <Button variant="ghost" size="sm" className="h-8 rounded-[8px]" onClick={onReset}>
          <Upload className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
          New profile
        </Button>
      </div>
    </div>
  );
}
