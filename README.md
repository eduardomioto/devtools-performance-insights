<div align="center">

<img src="public/logo_transparent.svg" alt="" width="56" height="56" />

# PerfAnalyzer · DevTools Performance Insights

**Find where your page spends its milliseconds.**

Drop a Chrome DevTools performance profile and see which request, WebAssembly module or 3D model slows the page down, with a score, a ranked list of issues and fixes you can apply.

[![CI](https://github.com/eduardomioto/devtools-performance-insights/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eduardomioto/devtools-performance-insights/actions/workflows/ci.yml)
[![CodeQL](https://github.com/eduardomioto/devtools-performance-insights/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/eduardomioto/devtools-performance-insights/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-black.svg)](CONTRIBUTING.md)

[**Open the app →**](https://www.perfinsights.link) · [Articles](https://www.perfinsights.link/articles) · [How to record a profile](https://www.perfinsights.link/how-to-record) · [Report a bug](https://github.com/eduardomioto/devtools-performance-insights/issues/new/choose)

</div>

<img width="1318" height="843" alt="PerfAnalyzer dashboard showing the performance score, request waterfall and analysis tabs" src="https://github.com/user-attachments/assets/b9811a22-7a6d-47b1-a5a2-6a21cde6f20d" />

## Why

The DevTools Performance panel records everything, but it does not tell you what to fix first. PerfAnalyzer reads the exported profile and answers three questions:

1. **How bad is it?** A 0–100 score built from documented rules ([scoring](https://www.perfinsights.link/scoring)).
2. **What is the cause?** Web Vitals measured from the trace, with the long tasks, layout shifts, interactions and requests behind them, ranked by severity.
3. **What do I change?** One fix per finding, with the numbers from your profile and a code example.

**Your profile never leaves your browser.** The file is parsed client-side. There is no upload, no server-side storage and no database.

## Features

- **Web Vitals**: LCP, INP, CLS, FCP, TTFB and Total Blocking Time, measured from the trace and rated against web.dev and Lighthouse thresholds.
- **Profile parsing**: `.json` and `.json.gz` traces up to 300 MB, parsed in a Web Worker so the page stays responsive.
- **WebAssembly**: compile, instantiate and load time per module.
- **3D models**: GLB/GLTF weight and loading cost.
- **Protocols**: HTTP/1.1, HTTP/2 and HTTP/3 side by side.
- **Domains**: requests and latency per origin.
- **Issues and fixes**: only the findings your profile supports, each with its evidence, and passed checks listed too.
- **Export**: copy or download the report as Markdown (for a PR or issue) or JSON.
- **Compare before & after**: load a second profile to see score, Web Vitals, workload totals and resolved/new issues side by side, or export the diff as Markdown.
- **Shareable summary links**: generate a privacy-safe URL hash in your browser (summary metrics and findings only, never the raw trace).
- **Chrome Extension (one-click profiling)**: record a live Chrome trace (with optional reload and Mobile 4× CPU / Fast 4G throttling) from the toolbar and send it straight to PerfAnalyzer — 100% locally, no DevTools export needed ([`extension/README.md`](extension/README.md)).
- **Learn the metrics**: [14 articles](https://www.perfinsights.link/articles) on LCP, INP, CLS, TTFB, TBT, long tasks, WASM, GLB and more, with official thresholds.
- **Sample profile**: try every view without recording anything.

## Quick start

Requirements: **Node.js 20.9+** (see [`.nvmrc`](.nvmrc)) and **Yarn 1** (`corepack enable` sets it up).

```bash
git clone https://github.com/eduardomioto/devtools-performance-insights.git
cd devtools-performance-insights
yarn install
yarn dev
```

Open http://localhost:3000, then load the sample or drop a profile exported from DevTools ([how to record one](https://www.perfinsights.link/how-to-record)).

### Scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `yarn dev`          | Development server with Turbopack          |
| `yarn build`        | Production build                           |
| `yarn start`        | Serve the production build                 |
| `yarn lint`         | ESLint (flat config, `eslint-config-next`) |
| `yarn type-check`   | TypeScript without emitting                |
| `yarn test`         | Jest unit tests for the analysis code      |
| `yarn extension:zip`| Package the Chrome Extension into `dist/`  |
| `yarn format:check` | Prettier check for `.ts`/`.tsx`            |
| `yarn format:write` | Prettier fix for `.ts`/`.tsx`              |

### Configuration

Only one variable, and it is optional:

| Variable               | Default                         | Used for                                                        |
| ---------------------- | ------------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.perfinsights.link` | Canonical URLs, sitemap, Open Graph tags                        |
| `NEXT_PUBLIC_GA_ID`    | unset locally                   | Optional Google Analytics 4 ID (off by default when self-hosted)|

Copy [`.env.example`](.env.example) to `.env.local` to override it.

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 3 · shadcn/ui on Radix · Recharts · Geist.

## Project structure

```
app/
  page.tsx                 # Analyzer (upload + dashboard)
  (site)/                  # Marketing and docs pages sharing one header/footer
    landing/ articles/ how-to-record/ scoring/ faq/
  sitemap.ts robots.ts manifest.ts opengraph-image.tsx
components/
  analyzer.tsx             # Client entry for the analyzer
  charts/                  # Recharts visualisations
  ui/                      # shadcn/ui primitives
lib/
  data-processing.ts       # Profile → analysis model
  performance-utils.ts     # Scoring rules
  articles.ts              # Article content
  seo.ts site.ts og.tsx    # Metadata, JSON-LD, OG images
extension/                 # Manifest V3 Chrome Extension (one-click CDP profiling)
types/                     # Profile and analysis types
```

## Contributing

Contributions are welcome, from typo fixes to new analyses. Start with [CONTRIBUTING.md](CONTRIBUTING.md); issues labelled [`good first issue`](https://github.com/eduardomioto/devtools-performance-insights/labels/good%20first%20issue) are a good entry point.

Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before taking part.

## Security

Do not open public issues for vulnerabilities. Follow [SECURITY.md](SECURITY.md) to report them privately.

## Support

See [SUPPORT.md](SUPPORT.md) for where to ask questions and how to get help.

## Sponsor

Development is sponsored by [amazingfood.ai](https://amazingfood.ai). You can also support the project through [GitHub Sponsors](https://github.com/sponsors/eduardomioto).

## License

[MIT](LICENSE)
