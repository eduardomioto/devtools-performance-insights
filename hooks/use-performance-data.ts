"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { generateComplexSampleData } from "@/lib/sample-data";
import { analyzeProfile } from "@/lib/data-processing";
import { parseProfileText, ProfileError, readProfileText } from "@/lib/parse-profile";
import type { ComplexPerformanceData } from "@/types/profiling-type";
import type { ProgressPhase, WorkerResponse } from "@/workers/profile.worker";

export type { ProgressPhase };

export function usePerformanceData() {
  const [performanceData, setPerformanceData] = useState<ComplexPerformanceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPhase, setUploadPhase] = useState<ProgressPhase | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => () => workerRef.current?.terminate(), []);

  const finish = useCallback((data: ComplexPerformanceData | null, message: string | null) => {
    if (data) setPerformanceData(data);
    setError(message);
    setIsLoading(false);
    setUploadPhase(null);
    setUploadProgress(0);
  }, []);

  /** Same pipeline on the main thread, for browsers without module workers. */
  const analyzeHere = useCallback(
    async (file: File) => {
      try {
        const text = await readProfileText(file, (f) => setUploadProgress(Math.round(f * 60)));
        const data = analyzeProfile(parseProfileText(text), {
          kind: "upload",
          fileName: file.name,
          fileSize: file.size,
        });
        finish(data, null);
      } catch (err) {
        finish(null, err instanceof ProfileError ? err.message : "The profile could not be analyzed.");
      }
    },
    [finish]
  );

  const analyzeFile = useCallback(
    (file: File) => {
      setIsLoading(true);
      setError(null);
      setUploadProgress(0);
      setUploadPhase("reading");
      workerRef.current?.terminate();

      let worker: Worker;
      try {
        worker = new Worker(new URL("../workers/profile.worker.ts", import.meta.url), { type: "module" });
      } catch {
        void analyzeHere(file);
        return;
      }
      workerRef.current = worker;
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const msg = e.data;
        if (msg.type === "progress") {
          setUploadPhase(msg.phase);
          setUploadProgress(Math.round(msg.fraction * 100));
          return;
        }
        worker.terminate();
        workerRef.current = null;
        if (msg.type === "done") finish(msg.data, null);
        else finish(null, msg.message);
      };
      worker.onerror = () => {
        worker.terminate();
        workerRef.current = null;
        void analyzeHere(file);
      };
      worker.postMessage({ file });
    },
    [analyzeHere, finish]
  );

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) analyzeFile(file);
    // Let the same file be picked again after a reset.
    if (event.target && "value" in event.target) event.target.value = "";
  };

  const handleComplexSampleData = () => {
    setError(null);
    setPerformanceData(generateComplexSampleData());
  };

  const resetData = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    setPerformanceData(null);
    setError(null);
    setIsLoading(false);
    setUploadPhase(null);
    setUploadProgress(0);
  };

  return {
    performanceData,
    isLoading,
    error,
    uploadProgress,
    uploadPhase,
    analyzeFile,
    handleFileUpload,
    handleComplexSampleData,
    resetData,
  };
}
