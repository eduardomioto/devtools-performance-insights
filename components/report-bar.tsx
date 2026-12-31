"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, Download, GitCompareArrows, Link2, Upload } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProgressPhase } from "@/hooks/use-performance-data";
import { formatBytes, formatMs } from "@/lib/format";
import { buildJsonReport, buildMarkdownReport, reportFileName } from "@/lib/report";
import { buildShareUrl } from "@/lib/share";
import type { ComplexPerformanceData } from "@/types/profiling-type";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PHASE_LABEL: Record<ProgressPhase, string> = {
  reading: "Reading comparison file",
  parsing: "Parsing comparison JSON",
  analyzing: "Measuring Web Vitals and requests",
};

interface ReportBarProps {
  data: ComplexPerformanceData;
  onReset: () => void;
  onCompare?: () => void;
  isComparing?: boolean;
  compareProgress?: number;
  comparePhase?: ProgressPhase | null;
  compareError?: string | null;
}

/** What was analysed, and the exports. Reports and share links are built in the browser; nothing is uploaded. */
export function ReportBar({
  data,
  onReset,
  onCompare,
  isComparing = false,
  compareProgress = 0,
  comparePhase = null,
  compareError = null,
}: ReportBarProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const { source } = data;
  const label = source.kind === "sample" ? "Sample profile" : (source.fileName ?? "Uploaded profile");

  const handleShare = async () => {
    const url = await buildShareUrl(data, window.location.href);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.history.replaceState(null, "", url.slice(url.indexOf("#")));
    }
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="num min-w-0 truncate text-xs text-muted-foreground">
          <span className="text-foreground">{label}</span>
          {source.fileSize ? ` · ${formatBytes(source.fileSize)}` : ""} · {formatMs(data.timeline.durationMs)} recorded
          · analysed in your browser
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {onCompare && (
            <Button
              variant="secondary"
              size="sm"
              className="h-8 rounded-[8px] border"
              disabled={isComparing}
              onClick={onCompare}
            >
              <GitCompareArrows className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
              Compare
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            className="h-8 rounded-[8px] border"
            onClick={() => void handleShare()}
            title="Copy a privacy-safe summary link encoded in the URL hash"
          >
            {shared ? (
              <Check className="mr-1.5 h-3.5 w-3.5" />
            ) : (
              <Link2 className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            {shared ? "Link copied" : "Share link"}
          </Button>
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

      {isComparing && (
        <div className="flex items-center gap-3 text-xs text-neutral-400" role="status" aria-live="polite">
          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-700 border-t-signal" />
          {comparePhase ? PHASE_LABEL[comparePhase] : "Loading comparison profile"}
          <span className="num text-muted-foreground">{compareProgress}%</span>
        </div>
      )}

      {compareError && (
        <Alert className="border-destructive/30 bg-destructive/[0.06]">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-sm text-foreground">{compareError}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
