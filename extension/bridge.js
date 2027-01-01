/*
 * Content script injected only on PerfAnalyzer origins.
 * Relays a pending trace transfer from the extension service worker to the
 * page via same-origin window.postMessage once Analyzer signals readiness.
 */

(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("source") !== "extension") return;
  const transferId = params.get("transfer");
  if (!transferId) return;

  const ORIGIN = window.location.origin;
  let started = false;

  function beginTransfer() {
    if (started) return;
    started = true;

    const port = chrome.runtime.connect({ name: "perfinsights-bridge" });
    port.onMessage.addListener((msg) => {
      if (!msg || typeof msg.type !== "string") return;
      if (msg.type === "trace-start") {
        window.postMessage(
          {
            type: "perfinsights:trace-start",
            transferId: msg.transferId,
            slot: msg.slot,
            fileName: msg.fileName,
            totalChunks: msg.totalChunks,
          },
          ORIGIN
        );
      } else if (msg.type === "trace-chunk") {
        window.postMessage(
          {
            type: "perfinsights:trace-chunk",
            transferId: msg.transferId,
            slot: msg.slot,
            index: msg.index,
            data: msg.data,
          },
          ORIGIN
        );
      } else if (msg.type === "trace-end") {
        window.postMessage({ type: "perfinsights:trace-end", transferId: msg.transferId, mode: msg.mode }, ORIGIN);
        port.disconnect();
      } else if (msg.type === "trace-error") {
        window.postMessage({ type: "perfinsights:trace-error", message: msg.message }, ORIGIN);
        port.disconnect();
      }
    });

    port.onDisconnect.addListener(() => {
      // Nothing to do; page handles completion or error.
    });

    port.postMessage({ type: "REQUEST_TRANSFER", transferId });
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== ORIGIN) return;
    if (event.data && event.data.type === "perfinsights:extension-ready") {
      beginTransfer();
    }
  });

  // Fallback in case the React listener mounted before this script attached.
  if (document.readyState === "complete") {
    setTimeout(beginTransfer, 250);
  } else {
    window.addEventListener("load", () => setTimeout(beginTransfer, 600), { once: true });
  }
})();
