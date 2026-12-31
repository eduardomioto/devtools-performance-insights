/// <reference lib="webworker" />
import { analyzeProfile } from "@/lib/data-processing";
import { parseProfileText, ProfileError, readProfileText } from "@/lib/parse-profile";
import type { ComplexPerformanceData } from "@/types/profiling-type";

export type WorkerRequest = { file: File };
export type ProgressPhase = "reading" | "parsing" | "analyzing";
export type WorkerResponse =
  | { type: "progress"; phase: ProgressPhase; fraction: number }
  | { type: "done"; data: ComplexPerformanceData }
  | { type: "error"; message: string };

const post = (msg: WorkerResponse) => self.postMessage(msg);

// Overall progress: reading 0–60 %, parsing 60–70 %, analysing 70–100 %.
let lastSent = -1;
const progress = (phase: ProgressPhase, fraction: number) => {
  const pct = Math.round(fraction * 100);
  if (pct === lastSent) return;
  lastSent = pct;
  post({ type: "progress", phase, fraction });
};

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { file } = event.data;
  try {
    progress("reading", 0);
    const text = await readProfileText(file, (f) => progress("reading", f * 0.6));
    progress("parsing", 0.6);
    const profile = parseProfileText(text);
    progress("analyzing", 0.7);
    const data = analyzeProfile(profile, { kind: "upload", fileName: file.name, fileSize: file.size }, (f) =>
      progress("analyzing", 0.7 + f * 0.3)
    );
    post({ type: "done", data });
  } catch (err) {
    post({
      type: "error",
      message:
        err instanceof ProfileError
          ? err.message
          : err instanceof RangeError
            ? "The profile is too large for this browser's memory. Record a shorter session."
            : "The profile could not be analyzed. If it opens in DevTools, please report it with the file attached.",
    });
  }
};
