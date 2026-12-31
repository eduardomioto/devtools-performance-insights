import Link from "next/link";
import { articles } from "@/lib/articles";
import { ArrowRight, Zap, Box, Activity, Globe } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata, webApplicationJsonLd } from "@/lib/seo";

// Preview rows taken from the bundled sample profile. Start and duration in ms.
const previewRows = [
  { name: "index.html", protocol: "h3", start: 0, dur: 85 },
  { name: "app.bundle.js", protocol: "h3", start: 90, dur: 240 },
  { name: "styles.css", protocol: "h2", start: 95, dur: 120 },
  { name: "physics-engine.wasm", protocol: "h2", start: 150, dur: 420 },
  { name: "graphics-renderer.wasm", protocol: "h2", start: 210, dur: 1180, slow: true },
  { name: "scene.glb", protocol: "h1", start: 330, dur: 610 },
  { name: "api/session", protocol: "h3", start: 360, dur: 95 },
  { name: "textures.ktx2", protocol: "h2", start: 520, dur: 380 },
  { name: "fonts/geist.woff2", protocol: "h3", start: 540, dur: 70 },
];
const totalMs = 1500;
const ticks = [0, 250, 500, 750, 1000, 1250, 1500];

const features = [
  {
    icon: Activity,
    title: "Web Vitals & LCP breakdown",
    body: "LCP split into TTFB, load delay, load duration and render delay, alongside INP, CLS, FCP, TTFB and TBT.",
  },
  {
    icon: Zap,
    title: "Scripts, 3rd-party & WASM",
    body: "Main-thread time per script, first-party vs third-party cost, plus WebAssembly download and compile times.",
  },
  {
    icon: Box,
    title: "3D models & heavy assets",
    body: "GLB and glTF model weight, slow requests, cache hits and the largest files to compress first.",
  },
  {
    icon: Globe,
    title: "Protocols, compare & share",
    body: "HTTP/1.1, HTTP/2 and HTTP/3 per domain, before/after trace comparison, Markdown export and private URL-hash links.",
  },
];

function WaterfallPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex h-11 items-center justify-between border-b px-5">
        <span className="num text-xs text-neutral-300">sample-profile.json</span>
        <span className="num text-xs text-muted-foreground">124 requests · 8 domains</span>
      </div>

      <div className="grid grid-cols-[148px_1fr] text-xs sm:grid-cols-[184px_1fr]">
        <div className="border-b border-r" />
        <div className="relative h-8 border-b">
          {ticks.map((t) => (
            <span
              key={t}
              className="num absolute top-2.5 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground first:translate-x-0 last:-translate-x-full"
              style={{ left: `${(t / totalMs) * 100}%` }}
            >
              {t === totalMs ? `${t} ms` : t}
            </span>
          ))}
        </div>

        {previewRows.map((row) => (
          <div key={row.name} className="contents">
            <div className="flex h-9 items-center justify-between gap-2 border-r px-4">
              <span className={`num truncate ${row.slow ? "text-foreground" : "text-neutral-400"}`}>{row.name}</span>
              <span className="num text-[11px] text-muted-foreground">{row.protocol}</span>
            </div>
            <div className="relative h-9">
              {ticks.slice(1, -1).map((t) => (
                <span
                  key={t}
                  aria-hidden
                  className="absolute inset-y-0 w-px bg-white/[0.06]"
                  style={{ left: `${(t / totalMs) * 100}%` }}
                />
              ))}
              <div
                className={`absolute top-3 h-3 rounded-[3px] ${row.slow ? "bg-signal" : "bg-neutral-700"}`}
                style={{ left: `${(row.start / totalMs) * 100}%`, width: `${(row.dur / totalMs) * 100}%` }}
              />
              {row.slow && (
                <span
                  className="num absolute top-3 flex h-3 items-center justify-end whitespace-nowrap pr-1.5 text-[10px] font-medium leading-none text-black"
                  style={{ left: `${(row.start / totalMs) * 100}%`, width: `${(row.dur / totalMs) * 100}%` }}
                >
                  {row.dur} ms
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 border-t px-5 py-3">
        <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />
        <span className="text-[13px] text-neutral-300">
          graphics-renderer.wasm blocks the main thread for <span className="num text-foreground">1180 ms</span>
        </span>
      </div>
    </div>
  );
}

export const metadata = pageMetadata({
  title: "Find what slows your page down",
  description:
    "Drop a Chrome DevTools performance profile for Web Vitals, 4-part LCP breakdown, script CPU, 1st/3rd-party cost, WASM, GLB and comparison.",
  path: "/landing",
});

export default function LandingPage() {
  return (
    <>
      <JsonLd data={webApplicationJsonLd} />
      {/* Hero */}
      <section className="mx-auto grid min-h-[calc(100vh-56px)] max-w-[1280px] items-center gap-12 px-6 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="space-y-8">
          <p className="num text-xs text-muted-foreground">Chrome DevTools · Performance profiles</p>
          <h1 className="text-4xl font-medium leading-[1.04] tracking-[-0.03em] sm:text-6xl">
            See which request, module or model slows your page down
          </h1>
          <p className="max-w-[36rem] text-lg leading-7 text-neutral-400">
            Drop a DevTools performance profile and get WASM, GLB and HTTP/1.1 to HTTP/3 analysis across every domain it
            touched.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
            >
              Analyze a profile
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link
              href="/how-to-record"
              className="flex h-12 items-center rounded-[10px] border bg-secondary px-5 text-[15px] text-foreground transition-colors hover:bg-accent"
            >
              How to record a profile
            </Link>
          </div>
        </div>

        <WaterfallPreview />
      </section>

      {/* Features */}
      <section id="features" className="border-t">
        <div className="mx-auto max-w-[1280px] px-6 py-24">
          <div className="mb-12 max-w-2xl space-y-4">
            <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl">What a profile tells you</h2>
            <p className="text-lg leading-7 text-neutral-400">
              Four views over the same recording, each one ending in concrete fixes ranked by impact.
            </p>
          </div>

          <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="space-y-3 bg-card p-6">
                <Icon className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />
                <h3 className="text-[15px] font-medium">{title}</h3>
                <p className="text-sm leading-6 text-neutral-400">{body}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-6 border-t pt-10 md:grid-cols-3">
            <div className="space-y-2">
              <span className="num text-xs text-signal">01 · Record</span>
              <h3 className="text-[15px] font-medium text-foreground">Export directly from Chrome DevTools</h3>
              <p className="text-sm leading-6 text-neutral-400">
                Save any .json or .json.gz trace up to 300 MB. Everything parses inside a local Web Worker so your
                profile never leaves your device.
              </p>
            </div>
            <div className="space-y-2">
              <span className="num text-xs text-signal">02 · Diagnose</span>
              <h3 className="text-[15px] font-medium text-foreground">Evidence backed by real trace events</h3>
              <p className="text-sm leading-6 text-neutral-400">
                Every issue and code fix is generated from the actual requests, long tasks, layout shifts and
                interactions in your recording.
              </p>
            </div>
            <div className="space-y-2">
              <span className="num text-xs text-signal">03 · Verify</span>
              <h3 className="text-[15px] font-medium text-foreground">Compare before and after in one click</h3>
              <p className="text-sm leading-6 text-neutral-400">
                Load a second trace after shipping a fix to check score and Web Vitals deltas, copy a Markdown diff for
                your pull request or share a compressed URL-hash summary.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="border-t">
        <div className="mx-auto max-w-[1280px] px-6 py-24">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-4">
              <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl">Learn the metrics</h2>
              <p className="text-lg leading-7 text-neutral-400">
                One article per metric, with thresholds and where to find it in a DevTools profile.
              </p>
            </div>
            <Link href="/articles" className="flex items-center gap-2 text-sm text-foreground hover:text-signal">
              All {articles.length} articles
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {articles.slice(0, 8).map((a) => (
              <Link
                key={a.slug}
                href={`/articles/${a.slug}`}
                className="space-y-2 bg-card p-5 transition-colors hover:bg-[#101012]"
              >
                <span className="num block text-xs text-signal">{a.short}</span>
                <span className="block text-[15px] font-medium text-foreground">{a.title}</span>
                {a.thresholds && (
                  <span className="num block text-xs text-muted-foreground">good ≤ {a.thresholds.good}</span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-6 py-20 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-medium tracking-[-0.02em]">Ready to optimize</h2>
            <p className="text-neutral-400">Export a profile from the Performance tab and drop it in.</p>
          </div>
          <Link
            href="/"
            className="flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
          >
            Get started free
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
      </section>
    </>
  );
}
