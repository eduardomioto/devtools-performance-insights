/** Display helpers shared by the charts and tables. Inputs are raw numbers; outputs are short, unit-bearing strings. */

export function formatMs(ms: number): string {
  if (!Number.isFinite(ms)) return "–";
  if (ms >= 10_000) return `${(ms / 1000).toFixed(1)} s`;
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms >= 10) return `${Math.round(ms)} ms`;
  return `${ms.toFixed(1)} ms`;
}

/** Compact axis label: 0, 500 ms, 1 s, 2.5 s. */
export function formatMsTick(ms: number): string {
  if (ms === 0) return "0";
  if (ms >= 1000) {
    const s = ms / 1000;
    return `${Number.isInteger(s) ? s : s.toFixed(1)} s`;
  }
  return `${Math.round(ms)} ms`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(bytes >= 100 * 1024 ? 0 : 1)} KB`;
  return `${Math.round(bytes)} B`;
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function formatPercent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** Share of a whole: "62%", "1.4%", "<0.1%". */
export function formatShare(fraction: number): string {
  if (fraction <= 0) return "0%";
  if (fraction < 0.001) return "<0.1%";
  if (fraction < 0.1) return `${(fraction * 100).toFixed(1)}%`;
  return `${Math.round(fraction * 100)}%`;
}

/** "https://cdn.example.com/a/b/app.js?v=2" -> "app.js" */
export function fileNameFromUrl(url: string): string {
  try {
    const { pathname, hostname } = new URL(url);
    const last = pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : hostname;
  } catch {
    return url.split("/").pop() || url;
  }
}

/** Round an axis maximum up to a clean step and return evenly spaced ticks. */
export function niceTicks(max: number, count = 5): number[] {
  if (max <= 0) return [0];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = 0; t <= max + step * 0.001; t += step) ticks.push(Math.round(t * 1000) / 1000);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** Keep axis labels inside the plot: first tick left-aligned, last right-aligned, others centred. */
export function tickAlignClass(fraction: number): string {
  if (fraction <= 0.01) return "";
  if (fraction >= 0.97) return "-translate-x-full";
  return "-translate-x-1/2";
}

const PROTOCOL_ORDER = ["http/1.0", "http/1.1", "http/2", "http/3"];
const PROTOCOL_LABEL: Record<string, string> = {
  "http/1.0": "HTTP/1.0",
  "http/1.1": "HTTP/1.1",
  "http/2": "HTTP/2",
  "http/3": "HTTP/3",
  unknown: "Unknown",
};

/** Display name for a normalised protocol ("http/2" → "HTTP/2"). */
export function protocolLabel(p: string): string {
  return PROTOCOL_LABEL[p.toLowerCase()] ?? p.toUpperCase();
}

/** Sort key: protocol versions in order, anything else (unknown, data, blob) after them. */
export function protocolRank(p: string): number {
  const i = PROTOCOL_ORDER.indexOf(p.toLowerCase());
  return i === -1 ? PROTOCOL_ORDER.length : i;
}

export const isKnownProtocol = (p: string) => PROTOCOL_ORDER.includes(p.toLowerCase());
