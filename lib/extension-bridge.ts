import { MAX_FILE_BYTES } from "@/lib/parse-profile";

export const EXTENSION_READY_TYPE = "perfinsights:extension-ready";
export const TRACE_START_TYPE = "perfinsights:trace-start";
export const TRACE_CHUNK_TYPE = "perfinsights:trace-chunk";
export const TRACE_END_TYPE = "perfinsights:trace-end";
export const TRACE_ERROR_TYPE = "perfinsights:trace-error";

const MAX_CHUNKS = 1000;

export type TransferSlot = "primary" | "before" | "after";
export type TransferMode = "analyze" | "compare";

export type ExtensionMessage =
  | {
      type: typeof TRACE_START_TYPE;
      transferId: string;
      slot: TransferSlot;
      fileName: string;
      totalChunks: number;
    }
  | {
      type: typeof TRACE_CHUNK_TYPE;
      transferId: string;
      slot: TransferSlot;
      index: number;
      data: string;
    }
  | {
      type: typeof TRACE_END_TYPE;
      transferId: string;
      mode: TransferMode;
    }
  | {
      type: typeof TRACE_ERROR_TYPE;
      message: string;
    };

export type ReceiveOutcome =
  | { kind: "ignored" }
  | { kind: "progress"; fraction: number }
  | { kind: "analyze"; file: File }
  | { kind: "compare"; before: File; after: File }
  | { kind: "error"; message: string };

const VALID_SLOTS = new Set<TransferSlot>(["primary", "before", "after"]);
const VALID_MODES = new Set<TransferMode>(["analyze", "compare"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Validate an untrusted window.postMessage payload against the extension bridge protocol. */
export function parseExtensionMessage(raw: unknown): ExtensionMessage | null {
  if (!isRecord(raw) || typeof raw.type !== "string") return null;

  if (raw.type === TRACE_START_TYPE) {
    const { transferId, slot, fileName, totalChunks } = raw;
    if (
      typeof transferId === "string" &&
      transferId.length > 0 &&
      transferId.length <= 128 &&
      typeof slot === "string" &&
      VALID_SLOTS.has(slot as TransferSlot) &&
      typeof fileName === "string" &&
      fileName.length > 0 &&
      fileName.length <= 180 &&
      typeof totalChunks === "number" &&
      Number.isInteger(totalChunks) &&
      totalChunks >= 1 &&
      totalChunks <= MAX_CHUNKS
    ) {
      return { type: TRACE_START_TYPE, transferId, slot: slot as TransferSlot, fileName, totalChunks };
    }
    return null;
  }

  if (raw.type === TRACE_CHUNK_TYPE) {
    const { transferId, slot, index, data } = raw;
    if (
      typeof transferId === "string" &&
      typeof slot === "string" &&
      VALID_SLOTS.has(slot as TransferSlot) &&
      typeof index === "number" &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < MAX_CHUNKS &&
      typeof data === "string"
    ) {
      return { type: TRACE_CHUNK_TYPE, transferId, slot: slot as TransferSlot, index, data };
    }
    return null;
  }

  if (raw.type === TRACE_END_TYPE) {
    const { transferId, mode } = raw;
    if (
      typeof transferId === "string" &&
      transferId.length > 0 &&
      typeof mode === "string" &&
      VALID_MODES.has(mode as TransferMode)
    ) {
      return { type: TRACE_END_TYPE, transferId, mode: mode as TransferMode };
    }
    return null;
  }

  if (raw.type === TRACE_ERROR_TYPE && typeof raw.message === "string" && raw.message.trim()) {
    return { type: TRACE_ERROR_TYPE, message: raw.message.trim().slice(0, 300) };
  }

  return null;
}

interface SlotBuffer {
  fileName: string;
  totalChunks: number;
  received: number;
  bytes: number;
  chunks: (string | undefined)[];
}

/**
 * Stateful chunk assembler for traces streamed from the PerfAnalyzer Chrome Extension.
 * Supports single-trace analysis and before/after pair comparison without uploading anything.
 */
export class ExtensionTransferReceiver {
  private activeId: string | null = null;
  private slots = new Map<TransferSlot, SlotBuffer>();

  reset() {
    this.activeId = null;
    this.slots.clear();
  }

  private progressFraction(): number {
    let total = 0;
    let received = 0;
    for (const s of this.slots.values()) {
      total += s.totalChunks;
      received += s.received;
    }
    return total > 0 ? Math.min(1, received / total) : 0;
  }

  private buildFile(slot: TransferSlot): File | null {
    const buf = this.slots.get(slot);
    if (!buf || buf.received !== buf.totalChunks) return null;
    if (buf.chunks.some((c) => typeof c !== "string")) return null;
    return new File(buf.chunks as string[], buf.fileName, { type: "application/json" });
  }

  receive(raw: unknown): ReceiveOutcome {
    const msg = parseExtensionMessage(raw);
    if (!msg) return { kind: "ignored" };

    if (msg.type === TRACE_ERROR_TYPE) {
      this.reset();
      return { kind: "error", message: msg.message };
    }

    if (msg.type === TRACE_START_TYPE) {
      if (this.activeId !== msg.transferId) {
        this.activeId = msg.transferId;
        this.slots.clear();
      }
      this.slots.set(msg.slot, {
        fileName: msg.fileName,
        totalChunks: msg.totalChunks,
        received: 0,
        bytes: 0,
        chunks: new Array<string | undefined>(msg.totalChunks),
      });
      return { kind: "progress", fraction: this.progressFraction() };
    }

    if (msg.transferId !== this.activeId) return { kind: "ignored" };

    if (msg.type === TRACE_CHUNK_TYPE) {
      const buf = this.slots.get(msg.slot);
      if (!buf || msg.index >= buf.totalChunks) return { kind: "ignored" };
      if (buf.chunks[msg.index] === undefined) {
        buf.received += 1;
        buf.bytes += msg.data.length;
        if (buf.bytes > MAX_FILE_BYTES) {
          this.reset();
          return { kind: "error", message: "The recorded trace exceeds the 300 MB limit." };
        }
      }
      buf.chunks[msg.index] = msg.data;
      return { kind: "progress", fraction: this.progressFraction() };
    }

    // TRACE_END_TYPE
    if (msg.mode === "compare") {
      const before = this.buildFile("before");
      const after = this.buildFile("after");
      this.reset();
      if (!before || !after) {
        return { kind: "error", message: "The comparison transfer from the extension was incomplete." };
      }
      return { kind: "compare", before, after };
    }

    const file = this.buildFile("primary");
    this.reset();
    if (!file) {
      return { kind: "error", message: "The trace transfer from the extension was incomplete." };
    }
    return { kind: "analyze", file };
  }
}
