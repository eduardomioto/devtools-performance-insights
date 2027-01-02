# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Add your entry under `[Unreleased]` in the same pull request as the change.

## [Unreleased]

### Added

- Web Vitals measured from the trace: LCP, INP, CLS, FCP, TTFB and Total Blocking Time, with long tasks, layout shifts, interactions and the LCP element as evidence.
- Issues and Optimize tabs generated from the profile: each finding only appears when the data shows it, with its numbers, the rows behind it, a fix with a code example and the passed checks.
- Export the analysis as Markdown or JSON, or copy the Markdown report.
- Compare two profiles side by side (before and after): score delta, Web Vitals deltas, workload totals, issue diff (resolved/new/unchanged), upload-screen shortcut and Markdown diff export.
- Client-side shareable links encoded in the URL hash for both single summaries (`#r1z=...`) and comparisons (`#c1z=...`) without uploading the trace.
- Manifest V3 Chrome Extension (`extension/`) that records live Chrome traces via `chrome.debugger` / CDP (`Tracing.start` + `IO.read`), supports optional reload, Mobile 4× CPU / Fast 4G throttling, before/after comparison with the previous recording, and streams the trace directly to PerfAnalyzer in the browser with zero server upload (`yarn extension:zip` packages it).
- Privacy policy and open-source transparency page at `/privacy` (linked in the footer and sitemap) documenting client-side trace handling, Chrome Extension permissions, and GitHub MIT repository links, plus ready-to-upload Chrome Web Store screenshots (`1280×800`), small promo tile (`440×280`), and listing copy in `extension/store-assets/`.
- Chrome extension page at `/extension` (linked in the header, footer, sitemap, the recording guide and the privacy policy): how the extension works, screenshots, privacy summary, install from source, and the Chrome Web Store button. The button shows "In review" until `CHROME_WEB_STORE_ID` is set in `lib/extension.ts`.
- 4-part LCP breakdown (TTFB, resource load delay, resource load duration, element render delay), main-thread script CPU attribution, and first-party vs third-party breakdown in the Resources tab and Issues diagnostics.
- HTTP security headers (CSP, X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy) in `next.config.mjs`.
- `.json.gz` profiles and bare trace-event arrays are accepted; Lighthouse reports, `.cpuprofile` and HAR files get a specific message.
- Unit tests for the analysis code (`yarn test`), run in CI.

- Open source project kit: issue forms, pull request template, CODEOWNERS, SUPPORT and GOVERNANCE guides, CI, CodeQL and dependency review workflows, `.editorconfig`, `.nvmrc` and `.env.example`.
- Articles section with one article per metric: LCP, INP, CLS, TTFB, FCP, Speed Index, DOMContentLoaded, load event, TBT, long tasks, WASM compile time, GLB model weight, HTTP protocols and network requests.
- Pages: how to record a profile, how the score is calculated, and FAQ.
- `sitemap.xml`, `robots.txt`, web manifest, generated Open Graph images and JSON-LD on every page.
- Styled 404 page.
- "Sponsored by amazingfood.ai" in the footer.

### Changed

- ESLint now covers the Chrome extension (`extension/`), with browser and WebExtension globals and `no-undef` on, since plain JS has no type checker.

- The score is built from Web Vitals and capped rules per area, so one problem can no longer push it to 0. The scoring page renders the same rules the code uses.
- Profiles are parsed in a Web Worker with real progress (reading, parsing, analysing), up to 300 MB.
- The sample is a deterministic synthetic trace that runs through the same parser as uploaded files.
- Request durations come from send to finish; unknown protocols are shown as unknown instead of HTTP/1.1.
- `yarn lint` and `yarn type-check` are clean and now block CI.
- `getTraceWindow` now prioritizes main-frame `navigationStart` over iframe navigations, and `extractNetworkRequests` distinguishes cached and Service Worker responses.
- Unified dashboard branding to PerfAnalyzer, made Google Analytics opt-in via `NEXT_PUBLIC_GA_ID` outside Vercel production, pinned `"latest"` dependency ranges, and updated `.docker/Dockerfile` for Node 22.
- Fixed SEO issues reported by LibreCrawl: removed `h1 → h3` heading skip on `/`, brought all 20 page titles into 30–60 chars and all meta descriptions under 155 chars, and expanded thin pages (`/`, `/landing`, `/how-to-record`, `/faq`, `/articles/dom-content-loaded`) with current product guidance.
- Improved `sitemap.xml` and `robots.txt`: deterministic ISO `<lastmod>` dates instead of `new Date()`, removed ignored `<changefreq>`/`<priority>` and non-standard `Host:` directive, and aligned the home page `<link rel="canonical">` (`https://www.perfinsights.link/`) with the sitemap `<loc>`.

- New black interface with a single amber accent, Geist typefaces and a timeline-style upload area.
- The dashboard uses the full screen width once a profile or the sample is loaded.
- Landing page rewritten around a live waterfall preview; the 3D scene was removed.
- Upgraded to Next.js 16 and React 19.2. Turbopack is now the default bundler.
- ESLint moved to a flat config (`eslint.config.mjs`); `yarn lint` runs `eslint .`.
- Yarn is the only package manager; `package-lock.json` was removed.
- The pre-commit hook only checks Prettier on staged `.ts`/`.tsx` files instead of running a full build; CI runs the build.

### Removed

- Fixed recommendations with invented savings, and GLB vertex and texture counts estimated from file size.
- Unused UI components, the unused toast system, 31 runtime dependencies they needed and 6 unused test packages.
- Unused `next-themes` / `ThemeProvider` wrapper (app is dark-only), orphan `.snyk`, duplicate `styles/globals.css`, and unused `public/placeholder-*` files.

- Unused dependencies: Expo, React Native, Three.js and React Three Fiber, the shadcn CLI and `@vercel/analytics`.

### Security

- Fixed the Dependabot alerts that affect the shipped app (Next.js 16.5.3 and patched transitive dependencies), including the critical Next.js advisories.

## History before this changelog

Work from July 2025 to January 2026 (initial analyzer, WASM/GLB/protocol analysis, charts, sample data, landing page, Google Analytics, dependency updates) was not versioned. See the [commit history](https://github.com/eduardomioto/devtools-performance-insights/commits/main).

[Unreleased]: https://github.com/eduardomioto/devtools-performance-insights/commits/main
