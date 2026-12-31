"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { generateComplexSampleData } from "@/lib/sample-data";
import { analyzeProfile } from "@/lib/data-processing";
import { parseProfileText, ProfileError, readProfileText } from "@/lib/parse-profile";
import type { ComplexPerformanceData } from "@/types/profiling-type";
import type { ProgressPhase, WorkerResponse } from "@/workers/profile.worker";

export type { ProgressPhase };

interface RunCallbacks {
  onProgress: (phase: ProgressPhase, progress: number) => void;
  onDone: (data: ComplexPerformanceData) => void;
  onError: (message: string) => void;
}

/** Same pipeline on the main thread, for browsers without module workers. */
async function analyzeOnMainThread(file: File, cb: RunCallbacks) {
  try {
    const text = await readProfileText(file, (f) => cb.onProgress("reading", Math.round(f * 60)));
    cb.onProgress("parsing", 65);
    const parsed = parseProfileText(text);
    cb.onProgress("analyzing", 80);
    const data = analyzeProfile(parsed, {
      kind: "upload",
      fileName: file.name,
      fileSize: file.size,
    });
    cb.onDone(data);
  } catch (err) {
    cb.onError(err instanceof ProfileError ? err.message : "The profile could not be analyzed.");
  }
}

function runInWorker(file: File, ref: React.MutableRefObject<Worker | null>, cb: RunCallbacks) {
  ref.current?.terminate();
  let worker: Worker;
  try {
    worker = new Worker(new URL("../workers/profile.worker.ts", import.meta.url), { type: "module" });
  } catch {
    void analyzeOnMainThread(file, cb);
    return;
  }
  ref.current = worker;
  worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
    const msg = e.data;
    if (msg.type === "progress") {
      cb.onProgress(msg.phase, Math.round(msg.fraction * 100));
      return;
    }
    worker.terminate();
    ref.current = null;
    if (msg.type === "done") cb.onDone(msg.data);
    else cb.onError(msg.message);
  };
  worker.onerror = () => {
    worker.terminate();
    ref.current = null;
    void analyzeOnMainThread(file, cb);
  };
  worker.postMessage({ file });
}

export function usePerformanceData() {
  const [performanceData, setPerformanceData] = useState<ComplexPerformanceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPhase, setUploadPhase] = useState<ProgressPhase | null>(null);

  // Secondary profile for before/after comparison.
  const [compareData, setCompareData] = useState<ComplexPerformanceData | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareProgress, setCompareProgress] = useState(0);
  const [comparePhase, setComparePhase] = useState<ProgressPhase | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const compareWorkerRef = useRef<Worker | null>(null);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      compareWorkerRef.current?.terminate();
    },
    []
  );

  const analyzeFile = useCallback((file: File) => {
    setIsLoading(true);
    setError(null);
    setUploadProgress(0);
    setUploadPhase("reading");
    runInWorker(file, workerRef, {
      onProgress: (phase, progress) => {
        setUploadPhase(phase);
        setUploadProgress(progress);
      },
      onDone: (data) => {
        setPerformanceData(data);
        setCompareData(null);
        setCompareError(null);
        setError(null);
        setIsLoading(false);
        setUploadPhase(null);
        setUploadProgress(0);
      },
      onError: (message) => {
        setError(message);
        setIsLoading(false);
        setUploadPhase(null);
        setUploadProgress(0);
      },
    });
  }, []);

  const compareWithFile = useCallback((file: File) => {
    setIsComparing(true);
    setCompareError(null);
    setCompareProgress(0);
    setComparePhase("reading");
    runInWorker(file, compareWorkerRef, {
      onProgress: (phase, progress) => {
        setComparePhase(phase);
        setCompareProgress(progress);
      },
      onDone: (data) => {
        setCompareData(data);
        setCompareError(null);
        setIsComparing(false);
        setComparePhase(null);
        setCompareProgress(0);
      },
      onError: (message) => {
        setCompareError(message);
        setIsComparing(false);
        setComparePhase(null);
        setCompareProgress(0);
      },
    });
  }, []);

  const analyzePair = useCallback((beforeFile: File | "sample", afterFile: File) => {
    setError(null);
    setCompareError(null);
    setCompareData(null);

    if (beforeFile === "sample") {
      setPerformanceData(generateComplexSampleData());
      setIsComparing(true);
      setCompareProgress(0);
      setComparePhase("reading");
      runInWorker(afterFile, compareWorkerRef, {
        onProgress: (phase, progress) => {
          setComparePhase(phase);
          setCompareProgress(progress);
        },
        onDone: (data) => {
          setCompareData(data);
          setIsComparing(false);
          setComparePhase(null);
          setCompareProgress(0);
        },
        onError: (message) => {
          setCompareError(message);
          setIsComparing(false);
          setComparePhase(null);
          setCompareProgress(0);
        },
      });
      return;
    }

    setIsLoading(true);
    setUploadProgress(0);
    setUploadPhase("reading");
    runInWorker(beforeFile, workerRef, {
      onProgress: (phase, progress) => {
        setUploadPhase(phase);
        setUploadProgress(Math.round(progress * 0.5));
      },
      onDone: (firstData) => {
        runInWorker(afterFile, compareWorkerRef, {
          onProgress: (phase, progress) => {
            setUploadPhase(phase);
            setUploadProgress(50 + Math.round(progress * 0.5));
          },
          onDone: (secondData) => {
            setPerformanceData(firstData);
            setCompareData(secondData);
            setError(null);
            setIsLoading(false);
            setUploadPhase(null);
            setUploadProgress(0);
          },
          onError: (message) => {
            setError(`After profile: ${message}`);
            setIsLoading(false);
            setUploadPhase(null);
            setUploadProgress(0);
          },
        });
      },
      onError: (message) => {
        setError(`Before profile: ${message}`);
        setIsLoading(false);
        setUploadPhase(null);
        setUploadProgress(0);
      },
    });
  }, []);

  const swapCompare = useCallback(() => {
    if (!performanceData || !compareData) return;
    setPerformanceData(compareData);
    setCompareData(performanceData);
  }, [performanceData, compareData]);

  const clearCompare = useCallback(() => {
    compareWorkerRef.current?.terminate();
    compareWorkerRef.current = null;
    setCompareData(null);
    setCompareError(null);
    setIsComparing(false);
    setComparePhase(null);
    setCompareProgress(0);
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) analyzeFile(file);
    // Let the same file be picked again after a reset.
    if (event.target && "value" in event.target) event.target.value = "";
  };

  const handleCompareUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) compareWithFile(file);
    if (event.target && "value" in event.target) event.target.value = "";
  };

  const handleComplexSampleData = () => {
    setError(null);
    setCompareData(null);
    setCompareError(null);
    setPerformanceData(generateComplexSampleData());
  };

  const resetData = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    compareWorkerRef.current?.terminate();
    compareWorkerRef.current = null;
    setPerformanceData(null);
    setError(null);
    setIsLoading(false);
    setUploadPhase(null);
    setUploadProgress(0);
    setCompareData(null);
    setCompareError(null);
    setIsComparing(false);
    setComparePhase(null);
    setCompareProgress(0);
  };

  return {
    performanceData,
    isLoading,
    error,
    uploadProgress,
    uploadPhase,
    compareData,
    isComparing,
    compareError,
    compareProgress,
    comparePhase,
    analyzeFile,
    analyzePair,
    compareWithFile,
    swapCompare,
    clearCompare,
    handleFileUpload,
    handleCompareUpload,
    handleComplexSampleData,
    resetData,
  };
}
