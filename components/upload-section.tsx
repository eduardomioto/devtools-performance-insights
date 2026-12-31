"use client";

import type React from "react";
import Link from "next/link";
import { useState, useCallback, useMemo } from "react";
import {
  Upload,
  AlertTriangle,
  Zap,
  Database,
  Cpu,
  Gauge,
  HelpCircle,
  X,
  ArrowRight,
  GitCompareArrows,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatBytes, formatCount } from "@/lib/format";
import { MAX_FILE_LABEL } from "@/lib/parse-profile";
import { diagnose } from "@/lib/diagnostics";
import { generateComplexSampleData } from "@/lib/sample-data";
import type { ProgressPhase } from "@/hooks/use-performance-data";

interface UploadSectionProps {
  isLoading: boolean;
  error: string | null;
  uploadProgress: number;
  uploadPhase: ProgressPhase | null;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onFileDrop: (file: File) => void;
  onComparePair: (before: File | "sample", after: File) => void;
  onLoadSample: () => void;
}

const PHASE_LABEL: Record<ProgressPhase, string> = {
  reading: "Reading the file",
  parsing: "Parsing JSON",
  analyzing: "Measuring Web Vitals and requests",
};

const ACCEPTED = /\.json(\.gz)?$|\.gz$/i;

const features = [
  {
    icon: Gauge,
    title: "Web Vitals from the trace",
    body: "LCP, INP, CLS, FCP, TTFB and Total Blocking Time, with the long tasks, shifts and interactions behind them.",
  },
  {
    icon: Zap,
    title: "WebAssembly performance",
    body: "Download, compile and instantiate time for every module, and the main-thread tasks they block.",
  },
  {
    icon: Cpu,
    title: "3D model optimization",
    body: "Size and load time of every GLB and glTF model, with the files to compress first.",
  },
  {
    icon: Database,
    title: "Multi-protocol analysis",
    body: "HTTP/1.1, HTTP/2 and HTTP/3 per domain, slow and failed requests, and render-blocking files.",
  },
];

const highlights = [
  { value: "6", label: "Web Vitals measured" },
  { value: "0 bytes", label: "Of your profile uploaded" },
  { value: MAX_FILE_LABEL, label: "Largest profile" },
];

// Ghost waterfall drawn behind the drop zone: start and width as % of the timeline.
// The slowest request carries the signal colour, the rest sit in neutral steps.
const ghostRows = [
  [0, 18],
  [4, 9],
  [6, 26],
  [14, 12],
  [21, 44],
  [30, 8],
  [33, 15],
  [47, 20],
  [52, 6],
  [60, 24],
];
const slowestRow = 4;

const rulerLabels = ["0", "250", "500", "750", "1000 ms"];

export function UploadSection({
  isLoading,
  error,
  uploadProgress,
  uploadPhase,
  onFileUpload,
  onFileDrop,
  onComparePair,
  onLoadSample,
}: UploadSectionProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [beforeFile, setBeforeFile] = useState<File | "sample" | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);

  // The sample is deterministic, so this line always matches what "Load sample" shows.
  const sampleSummary = useMemo(() => {
    const d = generateComplexSampleData();
    const bytes = d.networkRequests.reduce((s, r) => s + r.size, 0);
    const issues = diagnose(d).issues.length;
    return `${formatCount(d.networkRequests.length)} requests · ${formatBytes(bytes)} · ${d.wasmModules.length} WASM modules · ${d.glbFiles.length} 3D models · ${issues} issues`;
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      const files = [...e.dataTransfer.files];
      if (files.length === 0) return;
      const valid = (f: File) => f.type === "application/json" || ACCEPTED.test(f.name);
      if (files.length >= 2 && valid(files[0]) && valid(files[1])) {
        setDropError(null);
        onComparePair(files[0], files[1]);
        return;
      }
      const file = files[0];
      if (valid(file)) {
        setDropError(null);
        onFileDrop(file);
      } else {
        setDropError(`${file.name} is not a .json or .json.gz profile.`);
      }
    },
    [onComparePair, onFileDrop]
  );

  return (
    <div className="space-y-16">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        {/* Left column: what the tool reads */}
        <div className="space-y-10">
          <div className="space-y-5">
            <p className="num text-xs text-muted-foreground">Chrome DevTools · Performance profile</p>
            <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-foreground sm:text-[56px]">
              Find where your page spends its milliseconds
            </h1>
            <p className="max-w-[36rem] text-lg leading-7 text-neutral-400">
              Drop a Chrome DevTools trace to get its Web Vitals, the requests and tasks behind them, and what to fix
              first. The file is read in your browser and never leaves it.
            </p>
          </div>

          <ul className="divide-y border-y">
            {features.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 py-4">
                <Icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <div className="space-y-1">
                  <h2 className="text-[15px] font-medium text-foreground">{title}</h2>
                  <p className="text-sm leading-5 text-neutral-400">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          <dl className="grid grid-cols-3 gap-6">
            {highlights.map((item) => (
              <div key={item.label} className="space-y-1">
                <dt className="text-[13px] text-muted-foreground">{item.label}</dt>
                <dd className="num text-2xl font-medium text-foreground">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right column: the drop zone, drawn as an empty timeline */}
        <div className="space-y-4">
          <div
            className={`relative overflow-hidden rounded-2xl border bg-card transition-colors duration-150 ${
              isDragOver ? "border-signal/60" : "hover:border-neutral-700"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* ms ruler */}
            <div className="flex h-9 items-end justify-between border-b px-5 pb-2">
              {rulerLabels.map((label) => (
                <span key={label} className="num text-[11px] text-muted-foreground">
                  {label}
                </span>
              ))}
            </div>

            <Label htmlFor="profile-upload" className="block cursor-pointer">
              <div className="ms-ruler relative px-5 py-6">
                {/* ghost waterfall */}
                <div className="space-y-2" aria-hidden>
                  {ghostRows.map(([start, width], i) => (
                    <div key={i} className="h-3">
                      <div
                        className={`h-full rounded-[3px] ${
                          i === slowestRow ? "bg-signal/70" : i % 3 === 0 ? "bg-neutral-700" : "bg-neutral-800"
                        }`}
                        style={{ marginLeft: `${start}%`, width: `${width}%` }}
                      />
                    </div>
                  ))}
                </div>

                {/* call to action over the calm right side of the timeline */}
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-card/40 via-card/85 to-card/40">
                  <div className="space-y-4 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] border bg-secondary">
                      <Upload className="h-[18px] w-[18px] text-foreground" strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-lg font-medium text-foreground">
                        {isDragOver ? "Drop to analyze" : "Drop a DevTools profile"}
                      </h2>
                      <p className="text-sm text-neutral-400">Drag and drop the saved trace or click to browse</p>
                    </div>
                    <p className="num text-xs text-muted-foreground">
                      .json or .json.gz · up to {MAX_FILE_LABEL} · drop two files to compare
                    </p>
                  </div>
                </div>
              </div>
            </Label>

            <Input
              id="profile-upload"
              type="file"
              accept=".json,.gz,application/json,application/gzip"
              onChange={onFileUpload}
              disabled={isLoading}
              className="hidden"
            />

            {/* progress */}
            {isLoading && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-neutral-800">
                <div
                  className="h-full bg-signal transition-[width] duration-300 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* sample profile */}
          <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-[15px] font-medium text-foreground">No profile at hand? Try the sample</h2>
              <p className="num text-xs text-muted-foreground">{sampleSummary}</p>
            </div>
            <Button
              onClick={onLoadSample}
              disabled={isLoading}
              className="h-10 flex-shrink-0 rounded-[10px] px-4 font-medium transition-[transform,background-color] active:scale-[0.98]"
            >
              Load sample
              <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowInstructions(true)}
              className="flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <HelpCircle className="h-4 w-4" strokeWidth={1.5} />
              How to export a profile from Chrome DevTools
            </button>
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              className="flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <GitCompareArrows className="h-4 w-4" strokeWidth={1.5} />
              Compare two profiles
            </button>
          </div>

          {showCompare && (
            <div className="space-y-4 rounded-2xl border bg-card p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-medium text-foreground">Compare before &amp; after</h3>
                <span className="text-xs text-muted-foreground">Score, Web Vitals and issue diff</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <Label htmlFor="compare-before-input" className="text-xs text-muted-foreground">
                      Before
                    </Label>
                    <button
                      type="button"
                      onClick={() => setBeforeFile("sample")}
                      className="text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Use sample
                    </button>
                  </div>
                  <label
                    htmlFor="compare-before-input"
                    className="num block cursor-pointer truncate rounded-lg border bg-background px-3 py-2 text-xs text-neutral-300 transition-colors hover:border-neutral-700"
                  >
                    {beforeFile === "sample"
                      ? "Sample profile"
                      : beforeFile
                        ? beforeFile.name
                        : "Select baseline .json / .gz"}
                  </label>
                  <Input
                    id="compare-before-input"
                    type="file"
                    accept=".json,.gz,application/json,application/gzip"
                    disabled={isLoading}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f) setBeforeFile(f);
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="compare-after-input" className="block text-xs text-muted-foreground">
                    After
                  </Label>
                  <label
                    htmlFor="compare-after-input"
                    className="num block cursor-pointer truncate rounded-lg border bg-background px-3 py-2 text-xs text-neutral-300 transition-colors hover:border-neutral-700"
                  >
                    {afterFile ? afterFile.name : "Select new .json / .gz"}
                  </label>
                  <Input
                    id="compare-after-input"
                    type="file"
                    accept=".json,.gz,application/json,application/gzip"
                    disabled={isLoading}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f) setAfterFile(f);
                    }}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  className="h-9 rounded-[8px]"
                  disabled={isLoading || !beforeFile || !afterFile}
                  onClick={() => {
                    if (beforeFile && afterFile) onComparePair(beforeFile, afterFile);
                  }}
                >
                  Compare profiles
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          )}

          {(error || dropError) && (
            <Alert className="border-destructive/30 bg-destructive/[0.06]">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <AlertDescription className="text-sm text-foreground">{error ?? dropError}</AlertDescription>
            </Alert>
          )}

          {isLoading && (
            <div className="flex items-center gap-3 text-sm text-neutral-400" role="status" aria-live="polite">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-700 border-t-signal" />
              {uploadPhase ? PHASE_LABEL[uploadPhase] : "Starting"}
              <span className="num text-xs text-muted-foreground">{uploadProgress}%</span>
            </div>
          )}
        </div>

        {/* Instructions dialog */}
        {showInstructions && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShowInstructions(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="export-title"
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-popover p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 id="export-title" className="text-lg font-medium text-foreground">
                  How to export from Chrome DevTools
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowInstructions(false)}
                  className="h-8 w-8 p-0"
                  aria-label="Close"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>

              <ol className="space-y-4 text-sm leading-6 text-neutral-300">
                {[
                  <>
                    Open Chrome DevTools (<kbd className="num rounded border bg-secondary px-1.5 text-xs">F12</kbd>) and
                    go to the <span className="text-foreground">Performance</span> tab
                  </>,
                  <>
                    Click <span className="text-foreground">Record and reload</span> to capture the page load, then
                    click and type on the page so INP has interactions to measure
                  </>,
                  <>
                    Stop recording and use the <span className="text-foreground">Save profile</span> button (download
                    icon). Chrome saves a .json or .json.gz file
                  </>,
                  <>Drop that file here. It is read in your browser; nothing is uploaded</>,
                ].map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="num w-5 flex-shrink-0 pt-px text-xs text-signal">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>

              <p className="mt-6 border-t pt-4 text-[13px] leading-5 text-muted-foreground">
                Record with CPU and network throttling for numbers closer to a mid-range phone. Keep recordings short: a
                page load and a few interactions is enough.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* How the browser-only analyzer works */}
      <section aria-labelledby="how-it-works-title" className="border-t pt-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 id="how-it-works-title" className="text-xl font-medium tracking-[-0.02em] text-foreground">
              Built for real Chrome DevTools traces
            </h2>
            <p className="text-sm leading-6 text-neutral-400">
              Every metric, chart and fix comes directly from the trace events Chrome records, without uploading your
              data or inventing estimates.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-neutral-400">
            <Link href="/how-to-record" className="underline-offset-4 hover:text-foreground hover:underline">
              How to record a trace
            </Link>
            <Link href="/scoring" className="underline-offset-4 hover:text-foreground hover:underline">
              How the score works
            </Link>
            <Link href="/articles" className="underline-offset-4 hover:text-foreground hover:underline">
              Read metric guides
            </Link>
          </div>
        </div>

        <div className="grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-3">
          <div className="space-y-2 bg-card p-6">
            <h3 className="text-[15px] font-medium text-foreground">Pinpoint the real bottleneck</h3>
            <p className="text-sm leading-6 text-neutral-400">
              See the four-part LCP breakdown (TTFB, load delay, load duration and render delay), main-thread time by
              script, first-party vs third-party cost, and render-blocking files in one place.
            </p>
          </div>
          <div className="space-y-2 bg-card p-6">
            <h3 className="text-[15px] font-medium text-foreground">Compare before and after</h3>
            <p className="text-sm leading-6 text-neutral-400">
              Drop two traces side by side to verify whether an optimization actually improved your score, Core Web
              Vitals, transferred bytes and resolved issues, then export the diff as Markdown for your pull request.
            </p>
          </div>
          <div className="space-y-2 bg-card p-6">
            <h3 className="text-[15px] font-medium text-foreground">Share summaries safely</h3>
            <p className="text-sm leading-6 text-neutral-400">
              Parsing runs inside a local Web Worker up to {MAX_FILE_LABEL}. Shareable links compress only the summary
              numbers and findings into the URL hash, so raw traces and internal request URLs stay on your machine.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
