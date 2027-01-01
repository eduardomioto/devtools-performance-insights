# Chrome Web Store Listing & Assets

Ready-to-upload visual assets and copy for the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).

## Files in this folder

| File | Dimensions | Format | Where to upload |
| --- | --- | --- | --- |
| `../icons/icon128.png` | `128×128` | PNG | Store icon |
| `01-extension-recording.png` | `1280×800` | 24-bit PNG (no alpha) | Screenshot 1 (one-click recording popup) |
| `02-dashboard-vitals.png` | `1280×800` | 24-bit PNG (no alpha) | Screenshot 2 (score, Web Vitals & LCP breakdown) |
| `03-waterfall-resources.png` | `1280×800` | 24-bit PNG (no alpha) | Screenshot 3 (waterfall, script CPU & 1st/3rd-party) |
| `04-compare-before-after.png` | `1280×800` | 24-bit PNG (no alpha) | Screenshot 4 (before/after comparison diff) |
| `promo-small-440x280.png` | `440×280` | 24-bit PNG (no alpha) | Small promo tile |

## Store Listing copy

- **Name:** `PerfAnalyzer — One-Click Performance Trace`
- **Short description (124 / 132 chars):**
  `Record a Chrome DevTools performance trace in one click and open Web Vitals, waterfall & issues locally in PerfAnalyzer.`
- **Category:** `Developer Tools`
- **Homepage URL:** `https://www.perfinsights.link`
- **Support URL:** `https://github.com/eduardomioto/devtools-performance-insights/issues`
- **Privacy policy URL:** `https://www.perfinsights.link/privacy`

### Detailed description

```text
Record real Chrome DevTools performance profiles in one click and analyze them immediately in PerfAnalyzer — 100% locally in your browser, with zero server uploads.

HOW IT WORKS
1. Click the PerfAnalyzer icon on any http:// or https:// tab.
2. Choose "Record & reload" (full page load: TTFB, FCP, 4-part LCP breakdown, CLS, TBT) or "Record current page" (capture interactions and INP). Optionally enable Mobile throttling (4× CPU + Fast 4G).
3. Click "Stop & analyze". PerfAnalyzer opens automatically with your score, Web Vitals, request waterfall, main-thread script CPU attribution, first-party vs third-party breakdown, WASM/3D metrics, and ranked fixes.

FEATURES
• One-click CDP Tracing — no need to open DevTools, export a .json file, and drag-and-drop it manually.
• Compare before & after — tick "Compare with previous" on your second recording to open a side-by-side diff immediately.
• Download .json anytime — save the raw Chrome trace locally if you want to archive it or inspect it in DevTools.
• 100% local & open source — trace data never leaves your browser. Full MIT-licensed source code is public on GitHub:
  https://github.com/eduardomioto/devtools-performance-insights

SPONSOR
Sponsored by amazingfood.ai — https://amazingfood.ai
```

## Privacy tab (Developer Dashboard)

- **Single purpose description:**
  `Record a Chrome DevTools performance trace on the active tab on user request and stream it locally to PerfAnalyzer in the browser.`
- **Remote code:** `No, I am not using remote code`
- **Data usage:** Check **no user data collected** and certify compliance with the Chrome Web Store Limited Use policy.
- **Permission justifications:**
  - `debugger`: Attached to the active tab only while the user is actively recording, to run Chrome DevTools Protocol `Tracing.start`, `Tracing.end`, `IO.read`, and optional CPU/network throttling. Immediately detached on stop or cancel.
  - `tabs`: Opens the new PerfAnalyzer results tab when recording completes and resets state if the profiled tab is closed.
  - `activeTab`: Reads the active tab's URL and title in the popup so the user sees which tab will be recorded and so the trace gets a meaningful default filename.
  - `storage`: Persists the user's local preferences (throttling preset and target PerfAnalyzer URL) in `chrome.storage.local`.
  - `host_permissions` (`https://www.perfinsights.link/*`, `http://localhost:3000/*`, `http://127.0.0.1:3000/*`): Injects `bridge.js` solely on PerfAnalyzer origins (production or the user's self-hosted local open-source instance) to transfer the captured trace via `window.postMessage` with zero server upload.
