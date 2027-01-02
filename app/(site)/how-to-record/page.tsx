import type React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { Kbd } from "@/components/kbd";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Record a Chrome DevTools profile",
  description:
    "Step by step: record a page load or interaction in Chrome DevTools Performance, set throttling, and export the profile as .json or .json.gz.",
  path: "/how-to-record",
});

const steps: { title: string; body: React.ReactNode; plain?: string }[] = [
  {
    title: "Open a clean window",
    body: "Use a guest profile or an incognito window so extensions do not add their own work to the recording.",
  },
  {
    title: "Open DevTools and the Performance panel",
    plain: "Press F12 or Ctrl+Shift+I (Cmd+Option+I on macOS) and select the Performance tab.",
    body: (
      <>
        Press <Kbd>F12</Kbd> or <Kbd>Ctrl</Kbd> <Kbd>Shift</Kbd> <Kbd>I</Kbd> (<Kbd>⌘</Kbd> <Kbd>⌥</Kbd> <Kbd>I</Kbd> on
        macOS) and select the Performance tab.
      </>
    ),
  },
  {
    title: "Set throttling",
    body: "Open the capture settings with the gear icon. A 4x CPU slowdown and a 4G network preset get closer to what most mobile users experience. Enable Screenshots to get a filmstrip of the load.",
  },
  {
    title: "Record",
    plain:
      "For a page load use Record and reload (Ctrl+Shift+E). For an interaction, start a recording with Ctrl+E, use the page as a user would, then stop the recording.",
    body: (
      <>
        For a page load use Record and reload (<Kbd>Ctrl</Kbd> <Kbd>Shift</Kbd> <Kbd>E</Kbd>). For an interaction, start
        a recording with <Kbd>Ctrl</Kbd> <Kbd>E</Kbd>, use the page as a user would, then stop the recording.
      </>
    ),
  },
  {
    title: "Export the profile",
    body: "Use the download button in the Performance panel toolbar to save the trace. Depending on the Chrome version the file is saved as .json or compressed as .json.gz; both can be dropped in as they are.",
  },
  {
    title: "Drop it into PerfAnalyzer",
    body: "Open the analyzer and drop the .json file on the timeline. The file is read in your browser.",
  },
];

const tips = [
  "Record one scenario per profile, a page load or one interaction, so the timeline stays readable",
  "Keep recordings short: a few seconds of interaction is enough and keeps the file small",
  "Click a button or type in a field before stopping so Interaction to Next Paint (INP) has events to measure",
  "Repeat the recording two or three times and compare before and after traces under the same throttling preset",
  "Close other tabs that play media or run heavy scripts so background CPU work does not skew your tasks",
];

export default function HowToRecordPage() {
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to record a Chrome DevTools performance profile",
    description: "Record a page load or an interaction in the Chrome DevTools Performance panel and export it as JSON.",
    url: `${siteUrl}/how-to-record`,
    totalTime: "PT2M",
    tool: [{ "@type": "HowToTool", name: "Google Chrome or another Chromium browser" }],
    step: steps.map((step, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: step.title,
      text: step.plain ?? String(step.body),
      url: `${siteUrl}/how-to-record#step-${i + 1}`,
    })),
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={[
          howTo,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "How to record a profile", path: "/how-to-record" },
          ]),
        ]}
      />
      <PageIntro
        eyebrow="Guide · Chrome DevTools"
        title="How to record a performance profile"
        lead="PerfAnalyzer reads the JSON trace that the Chrome DevTools Performance panel exports. Recording a good one takes about a minute."
      />

      <div className="grid gap-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-12">
          <ol className="divide-y border-y">
            {steps.map((step, i) => (
              <li key={step.title} id={`step-${i + 1}`} className="grid scroll-mt-24 grid-cols-[48px_1fr] gap-4 py-6">
                <span className="num pt-0.5 text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                <div className="space-y-2">
                  <h2 className="text-lg font-medium text-foreground">{step.title}</h2>
                  <p className="leading-7 text-neutral-300">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <section aria-labelledby="measured-title" className="space-y-4">
            <h2 id="measured-title" className="text-xl font-medium tracking-[-0.02em] text-foreground">
              What gets measured from the trace
            </h2>
            <p className="leading-7 text-neutral-300">
              A page-load recording unlocks TTFB, FCP, the four-part LCP breakdown (TTFB, resource load delay, resource
              load duration and element render delay), CLS, Total Blocking Time, main-thread time per script,
              first-party vs third-party cost, HTTP protocols, WebAssembly compile times and 3D model sizes.
            </p>
            <p className="leading-7 text-neutral-300">
              Clicking buttons or typing before stopping also captures EventTiming entries so PerfAnalyzer can measure
              Interaction to Next Paint (INP) and list the slowest interactions. After shipping an optimization, export
              a second trace under the same throttling preset and use Compare to verify score deltas, Web Vitals
              improvements and resolved issues side by side.
            </p>
          </section>

          <section aria-labelledby="tips-title" className="space-y-4">
            <h2 id="tips-title" className="text-xl font-medium tracking-[-0.02em] text-foreground">
              Tips for a clean, repeatable profile
            </h2>
            <ul className="space-y-3">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-3 text-sm leading-6 text-neutral-300">
                  <span className="mt-2.5 h-1 w-1 flex-shrink-0 rounded-full bg-muted-foreground" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-[15px] font-medium text-foreground">Skip the export</h2>
            <p className="mb-4 text-sm leading-6 text-neutral-400">
              The Chrome extension records the trace in one click and opens it in PerfAnalyzer when you stop.
            </p>
            <Link href="/extension" className="flex items-center gap-2 text-sm text-foreground hover:text-signal">
              Get the extension
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-[15px] font-medium text-foreground">Then read the metrics</h2>
            <p className="mb-4 text-sm leading-6 text-neutral-400">
              Each article explains what one metric measures and where to find it in the recording.
            </p>
            <Link href="/articles" className="flex items-center gap-2 text-sm text-foreground hover:text-signal">
              Browse the articles
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
          <Link
            href="/"
            className="flex h-12 items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
          >
            Analyze a profile
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
