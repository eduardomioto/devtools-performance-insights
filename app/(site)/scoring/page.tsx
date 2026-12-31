import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How the performance score works",
  description:
    "The rules behind the PerfAnalyzer performance score and critical issue count: WASM compile time, GLB size, request count and slow requests.",
  path: "/scoring",
});

// Mirrors lib/performance-utils.ts. Update both together.
const penalties = [
  { rule: "WASM module compiles for more than 100 ms", points: "−5 per module", article: "wasm-compile-time" },
  { rule: "GLB model larger than 1 MB", points: "−10 per model", article: "glb-model-weight" },
  { rule: "More than 100 network requests", points: "−15 once", article: "network-requests" },
  { rule: "Request that takes longer than 1 s", points: "−2 per request", article: "network-requests" },
];

const critical = [
  { rule: "WASM module compiles for more than 100 ms", article: "wasm-compile-time" },
  { rule: "GLB model larger than 20 MB", article: "glb-model-weight" },
  { rule: "Request that takes longer than 2 s", article: "network-requests" },
  { rule: "More than 200 network requests in the profile", article: "network-requests" },
];

const bands = [
  { range: "90–100", label: "Good", tone: "text-positive", bar: "bg-positive/80", width: "10%" },
  { range: "50–89", label: "Needs work", tone: "text-warning", bar: "bg-warning/70", width: "40%" },
  { range: "0–49", label: "Poor", tone: "text-destructive", bar: "bg-destructive/70", width: "50%" },
];

export default function ScoringPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "How the score works", path: "/scoring" },
        ])}
      />
      <PageIntro
        eyebrow="Reference · Score rules"
        title="How the performance score works"
        lead="Every profile starts at 100 points. Each rule below takes points away, and the score never goes below 0. The same rules decide what counts as a critical issue."
      />

      <section className="mb-16 rounded-2xl border bg-card p-6" aria-labelledby="bands">
        <h2 id="bands" className="mb-5 text-[13px] text-muted-foreground">
          Score bands
        </h2>
        <div className="flex h-2 flex-row-reverse gap-0.5 overflow-hidden rounded-full">
          {bands.map((b) => (
            <div key={b.label} className={b.bar} style={{ width: b.width }} />
          ))}
        </div>
        <div className="mt-4 flex flex-row-reverse text-sm">
          {bands.map((b) => (
            <div key={b.label} style={{ width: b.width }} className="space-y-1 px-1 first:text-right">
              <p className={b.tone}>{b.label}</p>
              <p className="num text-xs text-muted-foreground">{b.range}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <RuleTable title="Penalties" caption="Points taken from 100" rows={penalties} />
        <RuleTable title="Critical issues" caption="Each one adds to the critical issue count" rows={critical} />
      </div>

      <p className="mt-12 max-w-2xl text-sm leading-6 text-muted-foreground">
        The score is a quick summary of the resources PerfAnalyzer analyzes. It is not a Lighthouse score and does not
        include Core Web Vitals, which come from real users. Read the articles to see how each metric is measured.
      </p>

      <Link
        href="/"
        className="mt-8 inline-flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
      >
        Analyze a profile
        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}

function RuleTable({
  title,
  caption,
  rows,
}: {
  title: string;
  caption: string;
  rows: { rule: string; points?: string; article: string }[];
}) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between border-b pb-3">
        <h2 className="text-[15px] font-medium text-foreground">{title}</h2>
        <span className="text-xs text-muted-foreground">{caption}</span>
      </div>
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.rule} className="flex items-center justify-between gap-6 py-4">
            <Link
              href={`/articles/${row.article}`}
              className="text-[15px] text-neutral-300 underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {row.rule}
            </Link>
            {row.points && <span className="num flex-shrink-0 text-sm text-foreground">{row.points}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
