import {
  ExtensionTransferReceiver,
  TRACE_CHUNK_TYPE,
  TRACE_END_TYPE,
  TRACE_ERROR_TYPE,
  TRACE_START_TYPE,
  parseExtensionMessage,
} from "@/lib/extension-bridge";
import { MAX_FILE_BYTES } from "@/lib/parse-profile";

describe("parseExtensionMessage", () => {
  it("ignores unrelated or malformed payloads", () => {
    expect(parseExtensionMessage(null)).toBeNull();
    expect(parseExtensionMessage("hello")).toBeNull();
    expect(parseExtensionMessage([])).toBeNull();
    expect(parseExtensionMessage({ type: "other:event" })).toBeNull();
    expect(
      parseExtensionMessage({
        type: TRACE_START_TYPE,
        transferId: "",
        slot: "primary",
        fileName: "trace.json",
        totalChunks: 1,
      })
    ).toBeNull();
    expect(
      parseExtensionMessage({
        type: TRACE_START_TYPE,
        transferId: "t1",
        slot: "invalid-slot",
        fileName: "trace.json",
        totalChunks: 1,
      })
    ).toBeNull();
    expect(
      parseExtensionMessage({
        type: TRACE_START_TYPE,
        transferId: "t1",
        slot: "primary",
        fileName: "trace.json",
        totalChunks: 0,
      })
    ).toBeNull();
    expect(
      parseExtensionMessage({
        type: TRACE_END_TYPE,
        transferId: "t1",
        mode: "unknown",
      })
    ).toBeNull();
  });

  it("parses valid start, chunk, end, and error messages", () => {
    expect(
      parseExtensionMessage({
        type: TRACE_START_TYPE,
        transferId: "t1",
        slot: "primary",
        fileName: "example.json",
        totalChunks: 2,
      })
    ).toEqual({
      type: TRACE_START_TYPE,
      transferId: "t1",
      slot: "primary",
      fileName: "example.json",
      totalChunks: 2,
    });

    expect(
      parseExtensionMessage({
        type: TRACE_CHUNK_TYPE,
        transferId: "t1",
        slot: "primary",
        index: 0,
        data: '{"traceEvents":[',
      })
    ).toEqual({
      type: TRACE_CHUNK_TYPE,
      transferId: "t1",
      slot: "primary",
      index: 0,
      data: '{"traceEvents":[',
    });

    expect(
      parseExtensionMessage({
        type: TRACE_END_TYPE,
        transferId: "t1",
        mode: "analyze",
      })
    ).toEqual({
      type: TRACE_END_TYPE,
      transferId: "t1",
      mode: "analyze",
    });

    expect(
      parseExtensionMessage({
        type: TRACE_ERROR_TYPE,
        message: "  Transfer expired  ",
      })
    ).toEqual({
      type: TRACE_ERROR_TYPE,
      message: "Transfer expired",
    });
  });
});

describe("ExtensionTransferReceiver", () => {
  it("reassembles a multi-chunk single trace in order even when chunks arrive out of order", async () => {
    const receiver = new ExtensionTransferReceiver();

    expect(
      receiver.receive({
        type: TRACE_START_TYPE,
        transferId: "tx-1",
        slot: "primary",
        fileName: "site-2026.json",
        totalChunks: 2,
      })
    ).toEqual({ kind: "progress", fraction: 0 });

    // Deliver chunk 1 before chunk 0
    expect(
      receiver.receive({
        type: TRACE_CHUNK_TYPE,
        transferId: "tx-1",
        slot: "primary",
        index: 1,
        data: '],"metadata":{}}',
      })
    ).toEqual({ kind: "progress", fraction: 0.5 });

    // Foreign transferId should be ignored
    expect(
      receiver.receive({
        type: TRACE_CHUNK_TYPE,
        transferId: "tx-other",
        slot: "primary",
        index: 0,
        data: "ignored",
      })
    ).toEqual({ kind: "ignored" });

    expect(
      receiver.receive({
        type: TRACE_CHUNK_TYPE,
        transferId: "tx-1",
        slot: "primary",
        index: 0,
        data: '{"traceEvents":[',
      })
    ).toEqual({ kind: "progress", fraction: 1 });

    const done = receiver.receive({
      type: TRACE_END_TYPE,
      transferId: "tx-1",
      mode: "analyze",
    });

    expect(done.kind).toBe("analyze");
    if (done.kind !== "analyze") return;
    expect(done.file.name).toBe("site-2026.json");
    expect(done.file.type).toBe("application/json");
    expect(await done.file.text()).toBe('{"traceEvents":[],"metadata":{}}');
  });

  it("reassembles a before/after comparison pair", async () => {
    const receiver = new ExtensionTransferReceiver();

    receiver.receive({
      type: TRACE_START_TYPE,
      transferId: "cmp-1",
      slot: "before",
      fileName: "before.json",
      totalChunks: 1,
    });
    receiver.receive({
      type: TRACE_CHUNK_TYPE,
      transferId: "cmp-1",
      slot: "before",
      index: 0,
      data: '{"traceEvents":[{"name":"before"}]}',
    });
    receiver.receive({
      type: TRACE_START_TYPE,
      transferId: "cmp-1",
      slot: "after",
      fileName: "after.json",
      totalChunks: 1,
    });
    const progress = receiver.receive({
      type: TRACE_CHUNK_TYPE,
      transferId: "cmp-1",
      slot: "after",
      index: 0,
      data: '{"traceEvents":[{"name":"after"}]}',
    });
    expect(progress).toEqual({ kind: "progress", fraction: 1 });

    const done = receiver.receive({
      type: TRACE_END_TYPE,
      transferId: "cmp-1",
      mode: "compare",
    });
    expect(done.kind).toBe("compare");
    if (done.kind !== "compare") return;
    expect(done.before.name).toBe("before.json");
    expect(done.after.name).toBe("after.json");
    expect(await done.before.text()).toContain("before");
    expect(await done.after.text()).toContain("after");
  });

  it("returns an error when a transfer ends with missing chunks or receives an error message", () => {
    const receiver = new ExtensionTransferReceiver();

    receiver.receive({
      type: TRACE_START_TYPE,
      transferId: "tx-inc",
      slot: "primary",
      fileName: "incomplete.json",
      totalChunks: 2,
    });
    receiver.receive({
      type: TRACE_CHUNK_TYPE,
      transferId: "tx-inc",
      slot: "primary",
      index: 0,
      data: "part0",
    });
    const incomplete = receiver.receive({
      type: TRACE_END_TYPE,
      transferId: "tx-inc",
      mode: "analyze",
    });
    expect(incomplete.kind).toBe("error");

    const err = receiver.receive({
      type: TRACE_ERROR_TYPE,
      message: "Trace transfer expired",
    });
    expect(err).toEqual({ kind: "error", message: "Trace transfer expired" });
  });

  it("rejects transfers exceeding MAX_FILE_BYTES", () => {
    const receiver = new ExtensionTransferReceiver();
    receiver.receive({
      type: TRACE_START_TYPE,
      transferId: "tx-big",
      slot: "primary",
      fileName: "huge.json",
      totalChunks: 2,
    });
    // Use a lightweight string-length spoof only via real chunk exceeding limit?
    // Allocate two 160MB strings would be slow in Jest, so test a single 10MB x 31 loop isn't needed:
    // Actually 10MB * 31 = 310MB is very fast in V8 (repeated string shares backing rope).
    const chunk = "a".repeat(10 * 1024 * 1024);
    const needed = Math.floor(MAX_FILE_BYTES / chunk.length) + 1;
    receiver.receive({
      type: TRACE_START_TYPE,
      transferId: "tx-huge",
      slot: "primary",
      fileName: "huge.json",
      totalChunks: needed,
    });
    let lastOutcome = receiver.receive({
      type: TRACE_CHUNK_TYPE,
      transferId: "tx-huge",
      slot: "primary",
      index: 0,
      data: chunk,
    });
    for (let i = 1; i < needed; i++) {
      lastOutcome = receiver.receive({
        type: TRACE_CHUNK_TYPE,
        transferId: "tx-huge",
        slot: "primary",
        index: i,
        data: chunk,
      });
    }
    expect(lastOutcome.kind).toBe("error");
    if (lastOutcome.kind === "error") {
      expect(lastOutcome.message).toMatch(/300 MB/i);
    }
  });
});
