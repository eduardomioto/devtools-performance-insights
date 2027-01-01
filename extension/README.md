# PerfAnalyzer Chrome Extension

Record Chrome DevTools performance profiles in one click and open them directly in [PerfAnalyzer](https://www.perfinsights.link) — **100% locally in your browser**.

## Features

- **Record & reload** (captures full page load: TTFB, FCP, 4-part LCP breakdown, CLS, TBT, requests, script CPU, 1st/3rd-party, WASM and 3D models) or **Record current page** (captures interactions and INP).
- **Optional Mobile throttling preset** (4× CPU slowdown + Fast 4G network).
- **Automatic hand-off**: streams the captured trace directly to a new PerfAnalyzer tab in chunks without saving a file or uploading anything to a server.
- **Compare with previous recording**: tick the checkbox before your second recording to open a before/after diff immediately.
- **Download last `.json`**: save the captured trace to disk anytime.

## Install locally (Load unpacked)

No build step is needed — this folder is ready to load directly into Chrome, Edge, or Brave:

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this `extension/` directory

## Package for the Chrome Web Store

From the repository root:

```bash
yarn extension:zip
```

This creates `dist/perfanalyzer-extension.zip` with the extension assets (excluding docs and `store-assets/`).

Ready-to-upload Chrome Web Store screenshots (`1280×800`, 24-bit PNG without alpha), small promo tile (`440×280`), and copy/justifications are in [`store-assets/`](store-assets/LISTING.md).

## Privacy & permissions

Full privacy policy & open-source audit links: **https://www.perfinsights.link/privacy**

- `debugger`: attaches to the active tab only while you are actively recording to call Chrome DevTools Protocol `Tracing.start` / `Tracing.end` and `IO.read`. Chrome displays its standard debugging banner while recording and removes it immediately on stop.
- `tabs` / `activeTab`: reads the active tab URL to name the trace file and opens the PerfAnalyzer results tab.
- `storage`: saves your preferred throttling preset and target PerfAnalyzer URL locally.
- **Zero uploads**: trace data stays in browser memory and is transferred locally to the PerfAnalyzer tab via `window.postMessage`.

## Sponsor

Development is sponsored by [amazingfood.ai](https://amazingfood.ai).
