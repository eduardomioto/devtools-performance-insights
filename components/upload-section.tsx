"use client";

import type React from "react";
import { useState, useCallback } from "react";
import { Upload, AlertTriangle, Zap, Database, Cpu, HelpCircle, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface UploadSectionProps {
  isLoading: boolean;
  error: string | null;
  uploadProgress: number;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onLoadSample: () => void;
}

const features = [
  {
    icon: Zap,
    title: "WebAssembly performance",
    body: "Analyze WASM compilation times, memory usage, and execution bottlenecks across modules.",
  },
  {
    icon: Cpu,
    title: "3D model optimization",
    body: "Deep dive into GLB/GLTF files, vertex counts, texture analysis, and rendering performance.",
  },
  {
    icon: Database,
    title: "Multi-protocol analysis",
    body: "Compare HTTP/1.1, HTTP/2, and HTTP/3 performance across multiple domains.",
  },
];

const highlights = [
  { value: "200+", label: "Metrics tracked" },
  { value: "8+", label: "Analysis views" },
  { value: "50+", label: "Optimization tips" },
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

export function UploadSection({ isLoading, error, uploadProgress, onFileUpload, onLoadSample }: UploadSectionProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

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

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (file.type === "application/json" || file.name.endsWith(".json")) {
          const syntheticEvent = {
            target: { files: files },
          } as React.ChangeEvent<HTMLInputElement>;
          onFileUpload(syntheticEvent);
        }
      }
    },
    [onFileUpload]
  );

  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      {/* Left column: what the tool reads */}
      <div className="space-y-10">
        <div className="space-y-5">
          <p className="num text-xs text-muted-foreground">Chrome DevTools · Performance profile</p>
          <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-foreground sm:text-[56px]">
            Find where your page spends its milliseconds
          </h1>
          <p className="max-w-[36rem] text-lg leading-7 text-neutral-400">
            Analyze complex Chrome profiles with WASM, GLB files, HTTP/2-3, and multi-domain architectures.
          </p>
        </div>

        <ul className="divide-y border-y">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4 py-4">
              <Icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-muted-foreground" strokeWidth={1.5} />
              <div className="space-y-1">
                <h3 className="text-[15px] font-medium text-foreground">{title}</h3>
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
                    <p className="text-sm text-neutral-400">Drag and drop your .json file or click to browse</p>
                  </div>
                  <p className="num text-xs text-muted-foreground">.json only · max 50 MB</p>
                </div>
              </div>
            </div>
          </Label>

          <Input
            id="profile-upload"
            type="file"
            accept=".json"
            onChange={onFileUpload}
            disabled={isLoading}
            className="hidden"
          />

          {/* progress */}
          {uploadProgress > 0 && uploadProgress < 100 && (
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
            <h3 className="text-[15px] font-medium text-foreground">No profile at hand? Try the sample</h3>
            <p className="num text-xs text-muted-foreground">
              547 requests · 10 WASM modules · 52 GLB files · 10 domains
            </p>
          </div>
          <Button
            onClick={onLoadSample}
            disabled={isLoading}
            className="h-10 flex-shrink-0 rounded-[10px] px-4 font-medium transition-[transform,background-color] active:scale-[0.98]"
          >
            {isLoading ? "Processing profile" : "Load sample"}
            {!isLoading && <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.5} />}
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setShowInstructions(true)}
          className="flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <HelpCircle className="h-4 w-4" strokeWidth={1.5} />
          How to export a profile from Chrome DevTools
        </button>

        {error && (
          <Alert className="border-destructive/30 bg-destructive/[0.06]">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-sm text-foreground">{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="flex items-center gap-3 text-sm text-neutral-400">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-700 border-t-signal" />
            Processing profile, this may take a moment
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
                <>Click record and interact with your application to capture performance data</>,
                <>
                  Stop recording and use the <span className="text-foreground">export</span> button (download icon) to
                  save the profile as a .json file
                </>,
                <>Upload the exported .json file here for the detailed analysis</>,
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
              For best results, record during complex interactions involving WASM modules, 3D rendering, or heavy
              network activity.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
