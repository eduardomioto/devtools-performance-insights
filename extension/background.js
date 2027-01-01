/*
 * PerfAnalyzer Chrome Extension — Service Worker (Manifest V3)
 *
 * Uses chrome.debugger + CDP Tracing (transferMode: ReturnAsStream) to capture
 * real Chrome DevTools performance traces and stream them straight to a local
 * PerfAnalyzer tab via extension/bridge.js. Nothing is ever uploaded.
 */

const DEFAULT_APP_URL = "https://www.perfinsights.link";
const CHUNK_SIZE = 512 * 1024; // 512 KB per message chunk
const IO_READ_SIZE = 1024 * 1024; // 1 MB per CDP IO.read

const TRACE_CATEGORIES = [
  "-*",
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  "disabled-by-default-devtools.timeline.frame",
  "disabled-by-default-devtools.timeline.stack",
  "disabled-by-default-lighthouse",
  "disabled-by-default-v8.cpu_profiler",
  "loading",
  "latencyInfo",
  "v8",
  "v8.execute",
  "blink.user_timing",
  "toplevel",
];

const RESTRICTED_PREFIXES = [
  "chrome://",
  "chrome-extension://",
  "devtools://",
  "edge://",
  "about:",
  "view-source:",
  "https://chrome.google.com/webstore",
  "https://chromewebstore.google.com",
];

const state = {
  status: "idle", // "idle" | "recording" | "collecting"
  tabId: null,
  tabUrl: "",
  tabTitle: "",
  startedAt: null,
  throttling: "none",
  reload: true,
  compareWithPrevious: false,
  lastError: null,
};

/** @type {Map<string, { mode: "analyze" | "compare", primary?: { fileName: string, text: string }, before?: { fileName: string, text: string }, after?: { fileName: string, text: string }, createdAt: number }>} */
const pendingTransfers = new Map();

/** @type {{ fileName: string, text: string, recordedAt: number, url: string } | null} */
let lastRecording = null;

/** @type {((params: any) => void) | null} */
let tracingCompleteResolver = null;

function publicState() {
  return {
    status: state.status,
    tabId: state.tabId,
    tabUrl: state.tabUrl,
    tabTitle: state.tabTitle,
    startedAt: state.startedAt,
    throttling: state.throttling,
    reload: state.reload,
    compareWithPrevious: state.compareWithPrevious,
    lastError: state.lastError,
    hasPrevious: Boolean(lastRecording),
    previousFileName: lastRecording?.fileName ?? null,
    previousSize: lastRecording?.text.length ?? 0,
  };
}

async function setBadge(text, color) {
  try {
    await chrome.action.setBadgeText({ text });
    if (color) await chrome.action.setBadgeBackgroundColor({ color });
  } catch {
    // Ignore badge errors if browser UI is closing.
  }
}

function resetState(errorMessage = null) {
  state.status = "idle";
  state.tabId = null;
  state.tabUrl = "";
  state.tabTitle = "";
  state.startedAt = null;
  state.compareWithPrevious = false;
  state.lastError = errorMessage;
  tracingCompleteResolver = null;
  void setBadge("", "#000000");
}

function sanitizeFileName(rawUrl) {
  let host = "trace";
  try {
    host = new URL(rawUrl).hostname.replace(/[^a-z0-9.-]+/gi, "-").replace(/^-+|-+$/g, "") || "trace";
  } catch {
    host = "trace";
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return `${host}-${stamp}.json`;
}

function validateAppUrl(raw) {
  const fallback = DEFAULT_APP_URL;
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const u = new URL(raw.trim());
    if (
      u.origin === "https://www.perfinsights.link" ||
      u.origin === "http://localhost:3000" ||
      u.origin === "http://127.0.0.1:3000"
    ) {
      return u.origin;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function isRestrictedUrl(url) {
  if (!url) return true;
  return RESTRICTED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

async function sendCommand(tabId, method, params = {}) {
  return chrome.debugger.sendCommand({ tabId }, method, params);
}

async function detachSafe(tabId) {
  if (tabId === null) return;
  try {
    await sendCommand(tabId, "Emulation.setCPUThrottlingRate", { rate: 1 });
  } catch {
    // Ignore if already detached.
  }
  try {
    await chrome.debugger.detach({ tabId });
  } catch {
    // Already detached.
  }
}

async function startRecording({ tabId, reload = true, throttling = "none", compareWithPrevious = false }) {
  if (state.status !== "idle") {
    throw new Error("A recording is already in progress.");
  }
  const tab = await chrome.tabs.get(tabId);
  if (!tab || isRestrictedUrl(tab.url || "")) {
    throw new Error("Chrome blocks profiling on internal browser pages. Switch to an http:// or https:// tab.");
  }

  state.lastError = null;
  await chrome.debugger.attach({ tabId }, "1.3");

  try {
    if (throttling === "mobile") {
      await sendCommand(tabId, "Emulation.setCPUThrottlingRate", { rate: 4 });
      await sendCommand(tabId, "Network.enable", {});
      await sendCommand(tabId, "Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
        connectionType: "cellular4g",
      });
    }

    await sendCommand(tabId, "Tracing.start", {
      transferMode: "ReturnAsStream",
      traceConfig: {
        recordMode: "recordUntilFull",
        includedCategories: TRACE_CATEGORIES,
      },
    });

    if (reload) {
      await sendCommand(tabId, "Page.enable", {});
      await sendCommand(tabId, "Page.reload", { ignoreCache: true });
    }
  } catch (err) {
    await detachSafe(tabId);
    throw err;
  }

  state.status = "recording";
  state.tabId = tabId;
  state.tabUrl = tab.url || "";
  state.tabTitle = tab.title || "";
  state.startedAt = Date.now();
  state.throttling = throttling;
  state.reload = Boolean(reload);
  state.compareWithPrevious = Boolean(compareWithPrevious && lastRecording);
  await setBadge("REC", "#e5484d");
  return publicState();
}

function decodeBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function readStreamText(tabId, handle) {
  const parts = [];
  for (;;) {
    const chunk = await sendCommand(tabId, "IO.read", { handle, size: IO_READ_SIZE });
    if (chunk?.data) {
      parts.push(chunk.base64Encoded ? decodeBase64Utf8(chunk.data) : chunk.data);
    }
    if (chunk?.eof) break;
  }
  try {
    await sendCommand(tabId, "IO.close", { handle });
  } catch {
    // Ignore close errors.
  }
  return parts.join("");
}

function waitForTracingComplete(timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      tracingCompleteResolver = null;
      reject(new Error("Timed out waiting for Chrome to finish writing the trace."));
    }, timeoutMs);
    tracingCompleteResolver = (params) => {
      clearTimeout(timer);
      tracingCompleteResolver = null;
      resolve(params);
    };
  });
}

function pruneStaleTransfers() {
  const now = Date.now();
  for (const [id, item] of pendingTransfers) {
    if (now - item.createdAt > 5 * 60 * 1000) pendingTransfers.delete(id);
  }
}

async function stopAndAnalyze({ appUrl = DEFAULT_APP_URL, compareWithPrevious } = {}) {
  if (state.status !== "recording" || state.tabId === null) {
    throw new Error("No recording is active.");
  }

  const tabId = state.tabId;
  const tabUrl = state.tabUrl;
  const shouldCompare = typeof compareWithPrevious === "boolean" ? compareWithPrevious : state.compareWithPrevious;
  state.status = "collecting";
  await setBadge("...", "#f5a524");

  let traceText = "";
  try {
    const completedPromise = waitForTracingComplete();
    await sendCommand(tabId, "Tracing.end", {});
    const completeParams = await completedPromise;
    if (!completeParams?.stream) {
      throw new Error("Chrome finished tracing without returning a trace stream.");
    }
    traceText = await readStreamText(tabId, completeParams.stream);
  } finally {
    await detachSafe(tabId);
    resetState(null);
  }

  if (!traceText || traceText.length < 10) {
    throw new Error("The captured trace was empty. Try recording for a second or two before stopping.");
  }

  const fileName = sanitizeFileName(tabUrl);
  const previous = lastRecording;
  lastRecording = { fileName, text: traceText, recordedAt: Date.now(), url: tabUrl };

  pruneStaleTransfers();
  const transferId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  if (shouldCompare && previous) {
    pendingTransfers.set(transferId, {
      mode: "compare",
      before: { fileName: previous.fileName, text: previous.text },
      after: { fileName, text: traceText },
      createdAt: Date.now(),
    });
  } else {
    pendingTransfers.set(transferId, {
      mode: "analyze",
      primary: { fileName, text: traceText },
      createdAt: Date.now(),
    });
  }

  const safeOrigin = validateAppUrl(appUrl);
  const targetUrl = `${safeOrigin}/?source=extension&transfer=${encodeURIComponent(transferId)}`;
  await chrome.tabs.create({ url: targetUrl });
  return { ...publicState(), transferId, fileName, bytes: traceText.length };
}

async function cancelRecording() {
  if (state.tabId !== null) {
    const tabId = state.tabId;
    try {
      await sendCommand(tabId, "Tracing.end", {});
    } catch {
      // Ignore if tracing was not started.
    }
    await detachSafe(tabId);
  }
  resetState(null);
  return publicState();
}

function streamTextToPort(port, transferId, slot, fileName, text) {
  const totalChunks = Math.max(1, Math.ceil(text.length / CHUNK_SIZE));
  port.postMessage({ type: "trace-start", transferId, slot, fileName, totalChunks });
  for (let i = 0; i < totalChunks; i++) {
    const data = text.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    port.postMessage({ type: "trace-chunk", transferId, slot, index: i, data });
  }
}

/* ----------------------------------------------------------- Chrome listeners */

chrome.debugger.onEvent.addListener((source, method, params) => {
  if (source.tabId !== state.tabId) return;
  if (method === "Tracing.tracingComplete" && tracingCompleteResolver) {
    tracingCompleteResolver(params);
  }
});

chrome.debugger.onDetach.addListener((source, reason) => {
  if (source.tabId !== state.tabId) return;
  if (state.status === "recording") {
    resetState(
      reason === "canceled_by_user"
        ? "Recording stopped because debugging was dismissed in Chrome."
        : `Debugger detached (${reason}).`
    );
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === state.tabId) {
    resetState("Recording stopped because the tab was closed.");
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handle = async () => {
    switch (message?.type) {
      case "GET_STATE":
        return { ok: true, state: publicState() };
      case "START_RECORDING":
        return { ok: true, state: await startRecording(message) };
      case "SET_COMPARE":
        state.compareWithPrevious = Boolean(message.compareWithPrevious && lastRecording);
        return { ok: true, state: publicState() };
      case "STOP_RECORDING":
        return { ok: true, state: await stopAndAnalyze(message) };
      case "CANCEL_RECORDING":
        return { ok: true, state: await cancelRecording() };
      default:
        return { ok: false, error: "Unknown command." };
    }
  };
  handle()
    .then(sendResponse)
    .catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      sendResponse({ ok: false, error: msg, state: publicState() });
    });
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "perfinsights-bridge") {
    port.onMessage.addListener((msg) => {
      if (msg?.type !== "REQUEST_TRANSFER" || typeof msg.transferId !== "string") return;
      const transfer = pendingTransfers.get(msg.transferId);
      if (!transfer) {
        port.postMessage({
          type: "trace-error",
          message: "Trace transfer expired or was already loaded. Record again from the extension.",
        });
        return;
      }
      pendingTransfers.delete(msg.transferId);
      try {
        if (transfer.mode === "compare" && transfer.before && transfer.after) {
          streamTextToPort(port, msg.transferId, "before", transfer.before.fileName, transfer.before.text);
          streamTextToPort(port, msg.transferId, "after", transfer.after.fileName, transfer.after.text);
          port.postMessage({ type: "trace-end", transferId: msg.transferId, mode: "compare" });
        } else if (transfer.primary) {
          streamTextToPort(port, msg.transferId, "primary", transfer.primary.fileName, transfer.primary.text);
          port.postMessage({ type: "trace-end", transferId: msg.transferId, mode: "analyze" });
        }
      } catch (err) {
        port.postMessage({
          type: "trace-error",
          message: err instanceof Error ? err.message : "Failed to deliver trace to PerfAnalyzer.",
        });
      }
    });
  } else if (port.name === "perfinsights-download") {
    port.onMessage.addListener((msg) => {
      if (msg?.type !== "REQUEST_LAST") return;
      if (!lastRecording) {
        port.postMessage({ type: "error", message: "No recording available in this session." });
        return;
      }
      const { fileName, text } = lastRecording;
      const totalChunks = Math.max(1, Math.ceil(text.length / CHUNK_SIZE));
      port.postMessage({ type: "start", fileName, totalChunks });
      for (let i = 0; i < totalChunks; i++) {
        port.postMessage({ type: "chunk", index: i, data: text.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) });
      }
      port.postMessage({ type: "end" });
    });
  }
});
