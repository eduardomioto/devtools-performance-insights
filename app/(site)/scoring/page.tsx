import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { SCORE_RULES, type ScoreCategory } from "@/lib/performance-utils";
import { CRITICAL_RULES } from "@/lib/diagnostics";

export const metadata = pageMetadata({
  title: "How the performance score works",
  description:
    "The rules behind the PerfAnalyzer score: Web Vitals measured from the trace, slow and failed requests, WASM compile time and 3D model size, each capped.",
  path: "/scoring",
});

const categories: ScoreCategory[] = ["Web Vitals", "Network", "WebAssembly", "3D models"];
const totalMax = SCORE_RULES.reduce((s, r) => s + r.max, 0);

const bands = [
  { range: "90–100", label: "Good", tone: "text-positive", bar: "bg-positive/80", width: "10%" },
  { range: "50–89", label: "Needs improvement", tone: "text-warning", bar: "bg-warning/70", width: "40%" },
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
        lead="Every profile starts at 100 points. Each rule below takes points away, up to its own limit, so one bad area cannot hide the rest. Metrics the recording cannot measure cost nothing."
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
        {categories.map((category) => {
          const rules = SCORE_RULES.filter((r) => r.category === category);
          const max = rules.reduce((s, r) => s + r.max, 0);
          return (
            <RuleTable
              key={category}
              title={category}
              caption={`up to ${max} points`}
              rows={rules.map((r) => ({
                rule: r.rule,
                points: `−${r.max} max`,
                article: r.article ?? "network-requests",
              }))}
            />
          );
        })}
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <RuleTable title="Critical issues" caption="Shown first, in red, on the Issues tab" rows={CRITICAL_RULES} />
        <section aria-label="Notes" className="space-y-4 text-sm leading-6 text-muted-foreground">
          <h2 className="border-b pb-3 text-[15px] font-medium text-foreground">Notes</h2>
          <p>
            The limits add up to {totalMax} points, so a score of 0 needs problems in every area at once. Web Vitals
            carry the most weight because they are what users feel.
          </p>
          <p>
            Web Vitals come from this one recording (lab data). Real users on other devices and networks will see
            different numbers; use field data such as the Chrome UX Report to confirm. TBT counts long tasks from the
            first paint to the end of the recording.
          </p>
          <p>
            The rules live in <code className="text-neutral-300">lib/performance-utils.ts</code>, and this page is
            rendered from them, so the two cannot disagree.
          </p>
        </section>
      </div>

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
