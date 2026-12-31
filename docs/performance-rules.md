# Performance rules

The rules are code, not prose, so this file only points to where they live. Change the code and the
pages that render it update with it.

| What | Where | Rendered on |
| --- | --- | --- |
| Web Vitals: how each metric is measured from the trace, and its good / poor thresholds | [`lib/web-vitals.ts`](../lib/web-vitals.ts) | Dashboard, Web Vitals panel; each metric's article |
| Score rules, each with its point limit | [`lib/performance-utils.ts`](../lib/performance-utils.ts) (`SCORE_RULES`, `getScoreBreakdown`) | [`/scoring`](<../app/(site)/scoring/page.tsx>) |
| Findings, their severity, evidence and fixes | [`lib/diagnostics.ts`](../lib/diagnostics.ts) (`diagnose`, `CRITICAL_RULES`) | Issues and Optimize tabs; `/scoring` (critical rules) |
| What is extracted from the trace (requests, WASM, 3D models) | [`lib/data-processing.ts`](../lib/data-processing.ts) | Overview, Resources and Protocols tabs |

Tests for all of the above are in [`__tests__/`](../__tests__) (`yarn test`). When you change a rule, update the
test that covers it and the "In PerfAnalyzer" section of the related article in [`lib/articles.ts`](../lib/articles.ts).
