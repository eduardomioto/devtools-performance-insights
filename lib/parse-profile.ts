import type { RawProfile } from "@/lib/data-processing";
import type { TraceEvent } from "@/lib/timeline";

/** Largest file accepted. Parsing needs several times the file size in memory. */
export const MAX_FILE_BYTES = 300 * 1024 * 1024;
export const MAX_FILE_LABEL = "300 MB";

/** An error whose message is safe and useful to show the user as is. */
export class ProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileError";
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/**
 * Accepts the shapes Chrome writes: `{ traceEvents, metadata }` from the Performance panel, or a bare
 * array of trace events (older exports and chrome://tracing). Other common files get a specific message.
 */
export function toRawProfile(json: unknown): RawProfile {
  let events: unknown;
  let metadata: Record<string, unknown> = {};
  if (Array.isArray(json)) {
    events = json;
  } else if (isObject(json)) {
    if (Array.isArray(json.traceEvents)) {
      events = json.traceEvents;
      if (isObject(json.metadata)) metadata = json.metadata;
    } else if ("lighthouseVersion" in json) {
      throw new ProfileError(
        "This is a Lighthouse report. Record in the DevTools Performance panel instead and save the trace."
      );
    } else if ("nodes" in json && "samples" in json) {
      throw new ProfileError(
        "This is a CPU profile (.cpuprofile). Record in the DevTools Performance panel instead and save the trace."
      );
    } else if (isObject(json.log) && Array.isArray(json.log.entries)) {
      throw new ProfileError(
        "This is a HAR file from the Network panel. Record in the Performance panel instead and save the trace."
      );
    }
  }
  if (!Array.isArray(events)) {
    throw new ProfileError("This file is not a Chrome performance profile. It needs a list of trace events.");
  }
  const traceEvents = events.filter(isObject) as TraceEvent[];
  if (traceEvents.length === 0) throw new ProfileError("The profile has no trace events. Record again and save it.");
  return { traceEvents, metadata };
}

/** Parses JSON text, turning syntax errors into a message about the file. */
export function parseProfileText(text: string): RawProfile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ProfileError("The file is not valid JSON. It may be truncated; save the profile again.");
  }
  return toRawProfile(json);
}

/**
 * Reads a profile file as text, gunzipping `.json.gz` (detected by its magic bytes, not the name).
 * `onProgress` gets the fraction of the file read so far.
 */
export async function readProfileText(file: Blob, onProgress?: (fraction: number) => void): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new ProfileError(
      `The file is ${Math.round(file.size / 1024 / 1024)} MB, over the ${MAX_FILE_LABEL} limit. Record a shorter session.`
    );
  }
  if (file.size === 0) throw new ProfileError("The file is empty.");

  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const gzipped = head[0] === 0x1f && head[1] === 0x8b;

  let read = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      read += chunk.byteLength;
      onProgress?.(Math.min(1, read / file.size));
      controller.enqueue(chunk);
    },
  });

  let stream: ReadableStream<Uint8Array> = file.stream().pipeThrough(counter);
  if (gzipped) {
    if (typeof DecompressionStream === "undefined") {
      throw new ProfileError("This browser cannot open .gz files. Unzip the profile and upload the .json.");
    }
    stream = stream.pipeThrough(new DecompressionStream("gzip") as unknown as TransformStream<Uint8Array, Uint8Array>);
  }

  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  const parts: string[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
    }
  } catch {
    throw new ProfileError(
      gzipped ? "The .gz file is damaged and could not be unzipped." : "The file could not be read."
    );
  }
  return parts.join("");
}
