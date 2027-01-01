const $ = (id) => document.getElementById(id);

const viewIdle = $("view-idle");
const viewRecording = $("view-recording");
const viewCollecting = $("view-collecting");
const statusPill = $("status-pill");
const tabHost = $("tab-host");
const recHost = $("rec-host");
const elapsedEl = $("elapsed");
const throttlingEl = $("throttling");
const appUrlEl = $("app-url");
const previousBox = $("previous-box");
const prevNameEl = $("prev-name");
const comparePrevEl = $("compare-prev");
const recCompareBox = $("rec-compare-box");
const recPrevNameEl = $("rec-prev-name");
const comparePrevRecEl = $("compare-prev-rec");
const errorBox = $("error-box");

const btnRecordReload = $("btn-record-reload");
const btnRecordCurrent = $("btn-record-current");
const btnStop = $("btn-stop");
const btnCancel = $("btn-cancel");
const btnDownloadLast = $("btn-download-last");

let activeTabId = null;
let timerInterval = null;

function formatElapsed(ms) {
  const sec = Math.max(0, ms / 1000);
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(1).padStart(4, "0");
  return `${String(mins).padStart(2, "0")}:${rem}`;
}

function hostFromUrl(url) {
  if (!url) return "Unavailable tab";
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? `${u.hostname}${u.pathname}` : url;
  } catch {
    return url;
  }
}

function showError(msg) {
  if (!msg) {
    errorBox.classList.add("hidden");
    errorBox.textContent = "";
    return;
  }
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function render(st) {
  stopTimer();
  viewIdle.classList.toggle("hidden", st.status !== "idle");
  viewRecording.classList.toggle("hidden", st.status !== "recording");
  viewCollecting.classList.toggle("hidden", st.status !== "collecting");

  statusPill.className = "badge";
  if (st.status === "recording") {
    statusPill.textContent = "Recording";
    statusPill.classList.add("recording");
    recHost.textContent = hostFromUrl(st.tabUrl);
    const update = () => {
      elapsedEl.textContent = formatElapsed(Date.now() - (st.startedAt || Date.now()));
    };
    update();
    timerInterval = setInterval(update, 100);
  } else if (st.status === "collecting") {
    statusPill.textContent = "Collecting";
    statusPill.classList.add("collecting");
  } else {
    statusPill.textContent = "Ready";
  }

  if (st.hasPrevious && st.previousFileName) {
    previousBox.classList.remove("hidden");
    prevNameEl.textContent = st.previousFileName;
    recCompareBox.classList.remove("hidden");
    recPrevNameEl.textContent = st.previousFileName;
    if (typeof st.compareWithPrevious === "boolean") {
      comparePrevEl.checked = st.compareWithPrevious;
      comparePrevRecEl.checked = st.compareWithPrevious;
    }
  } else {
    previousBox.classList.add("hidden");
    recCompareBox.classList.add("hidden");
    comparePrevEl.checked = false;
    comparePrevRecEl.checked = false;
  }

  if (st.lastError) showError(st.lastError);
}

async function send(msg) {
  return chrome.runtime.sendMessage(msg);
}

async function start(reload) {
  showError(null);
  if (activeTabId === null) {
    showError("No active tab found.");
    return;
  }
  btnRecordReload.disabled = true;
  btnRecordCurrent.disabled = true;
  try {
    const res = await send({
      type: "START_RECORDING",
      tabId: activeTabId,
      reload,
      throttling: throttlingEl.value,
      compareWithPrevious: comparePrevEl.checked,
    });
    if (!res?.ok) {
      showError(res?.error || "Could not start recording.");
    }
    if (res?.state) render(res.state);
  } finally {
    btnRecordReload.disabled = false;
    btnRecordCurrent.disabled = false;
  }
}

btnRecordReload.addEventListener("click", () => void start(true));
btnRecordCurrent.addEventListener("click", () => void start(false));

btnStop.addEventListener("click", async () => {
  showError(null);
  btnStop.disabled = true;
  btnCancel.disabled = true;
  render({ status: "collecting", hasPrevious: false });
  try {
    const res = await send({
      type: "STOP_RECORDING",
      appUrl: appUrlEl.value,
      compareWithPrevious: comparePrevRecEl.checked,
    });
    if (!res?.ok) {
      showError(res?.error || "Failed to collect trace.");
      if (res?.state) render(res.state);
      return;
    }
    window.close();
  } finally {
    btnStop.disabled = false;
    btnCancel.disabled = false;
  }
});

btnCancel.addEventListener("click", async () => {
  showError(null);
  const res = await send({ type: "CANCEL_RECORDING" });
  if (res?.state) render(res.state);
});

btnDownloadLast.addEventListener("click", () => {
  showError(null);
  const port = chrome.runtime.connect({ name: "perfinsights-download" });
  let fileName = "perfinsights-trace.json";
  const chunks = [];
  port.onMessage.addListener((msg) => {
    if (msg.type === "start") {
      fileName = msg.fileName || fileName;
    } else if (msg.type === "chunk") {
      chunks.push(msg.data);
    } else if (msg.type === "end") {
      const url = URL.createObjectURL(new Blob(chunks, { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      port.disconnect();
    } else if (msg.type === "error") {
      showError(msg.message);
      port.disconnect();
    }
  });
  port.postMessage({ type: "REQUEST_LAST" });
});

comparePrevRecEl.addEventListener("change", () => {
  comparePrevEl.checked = comparePrevRecEl.checked;
  void send({ type: "SET_COMPARE", compareWithPrevious: comparePrevRecEl.checked });
});

throttlingEl.addEventListener("change", () => {
  void chrome.storage.local.set({ throttling: throttlingEl.value });
});

appUrlEl.addEventListener("change", () => {
  void chrome.storage.local.set({ appUrl: appUrlEl.value });
});

async function init() {
  const [saved, tabs, res] = await Promise.all([
    chrome.storage.local.get(["throttling", "appUrl"]),
    chrome.tabs.query({ active: true, currentWindow: true }),
    send({ type: "GET_STATE" }),
  ]);

  if (saved.throttling) throttlingEl.value = saved.throttling;
  if (saved.appUrl) appUrlEl.value = saved.appUrl;

  const tab = tabs[0];
  activeTabId = tab?.id ?? null;
  tabHost.textContent = hostFromUrl(tab?.url || "");

  if (res?.state) render(res.state);
}

void init();
