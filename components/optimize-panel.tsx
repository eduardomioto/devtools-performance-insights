"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { SeverityBadge } from "@/components/status-badge";
import type { Diagnosis, Issue, Severity } from "@/lib/diagnostics";

const GROUPS: { severity: Severity; title: string; note: string }[] = [
  { severity: "critical", title: "Fix first", note: "These cost the most points and the most user time." },
  { severity: "warning", title: "Then", note: "Clear wins once the critical items are done." },
  { severity: "info", title: "Worth a look", note: "Smaller gains, or good practice for the next release." },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
      ) : (
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function FixCard({ issue, step, onShowIssue }: { issue: Issue; step: number; onShowIssue: (id: string) => void }) {
  const { fix } = issue;
  return (
    <article id={`fix-${issue.id}`} className="scroll-mt-24 rounded-xl border bg-card">
      <div className="flex gap-4 p-5">
        <span className="num w-6 shrink-0 pt-0.5 text-xs text-signal">{String(step).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1 space-y-3">
          <h3 className="text-[15px] font-medium text-foreground">{fix.title}</h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-neutral-400">
            <SeverityBadge severity={issue.severity} />
            <span aria-hidden>·</span>
            <button
              type="button"
              onClick={() => onShowIssue(issue.id)}
              className="text-left text-neutral-200 underline-offset-4 hover:underline"
              title="See the evidence in the Issues tab"
            >
              {issue.title}
            </button>
          </p>
          {issue.impact && <p className="max-w-3xl text-[13px] leading-relaxed text-neutral-300">{issue.impact}</p>}
          <ol className="max-w-3xl list-decimal space-y-1.5 pl-4 text-[13px] leading-relaxed text-neutral-300 marker:text-muted-foreground">
            {fix.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {fix.snippet && (
            <figure className="max-w-3xl overflow-hidden rounded-lg border bg-background">
              <figcaption className="flex items-center justify-between border-b px-3 py-1.5 text-xs text-muted-foreground">
                {fix.snippet.label}
                <CopyButton text={fix.snippet.code} />
              </figcaption>
              <pre className="overflow-x-auto p-3 text-xs leading-relaxed text-neutral-200">
                <code>{fix.snippet.code}</code>
              </pre>
            </figure>
          )}
          {issue.article && (
            <Link
              href={`/articles/${issue.article}`}
              className="inline-block text-xs text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
            >
              Read the full guide
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** Optimize tab: the action plan, one fix per finding, in the order that pays off most. */
export function OptimizePanel({ diagnosis, onShowIssue }: { diagnosis: Diagnosis; onShowIssue: (id: string) => void }) {
  if (diagnosis.issues.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="text-[15px] text-foreground">Nothing to fix in this profile.</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Every check passed. Record a heavier interaction or a cold load to look for regressions.
        </p>
      </div>
    );
  }
  let step = 0;
  return (
    <div className="space-y-8">
      {GROUPS.map((g) => {
        const items = diagnosis.issues.filter((i) => i.severity === g.severity);
        if (items.length === 0) return null;
        return (
          <section key={g.severity} aria-labelledby={`group-${g.severity}`} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 id={`group-${g.severity}`} className="text-[15px] font-medium text-foreground">
                {g.title}
              </h2>
              <p className="text-xs text-muted-foreground">{g.note}</p>
            </div>
            {items.map((issue) => (
              <FixCard key={issue.id} issue={issue} step={++step} onShowIssue={onShowIssue} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
