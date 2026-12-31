"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { DataTable } from "@/components/charts/chart-card";
import { SeverityBadge } from "@/components/status-badge";
import type { Diagnosis, Evidence, Issue, Severity } from "@/lib/diagnostics";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

type Filter = "all" | Severity;

export function EvidenceTable({ evidence, caption }: { evidence: Evidence; caption: string }) {
  return (
    <div className="max-w-3xl overflow-x-auto">
      <DataTable
        caption={caption}
        columns={evidence.columns.map((label, i) => ({
          label,
          align: evidence.numeric?.includes(i) ? ("right" as const) : undefined,
        }))}
        rows={evidence.rows.map((row) =>
          row.map((cell, i) =>
            i === 0 ? (
              <span key={i} className="block max-w-[28rem] truncate" title={cell}>
                {cell}
              </span>
            ) : (
              cell
            )
          )
        )}
      />
      {evidence.more ? (
        <p className="pt-2 text-xs text-muted-foreground">and {formatCount(evidence.more)} more</p>
      ) : null}
    </div>
  );
}

function IssueCard({ issue, onShowFix }: { issue: Issue; onShowFix: (id: string) => void }) {
  return (
    <article id={`issue-${issue.id}`} className="scroll-mt-24 rounded-xl border bg-card">
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <SeverityBadge severity={issue.severity} />
          <span className="text-xs text-muted-foreground">{issue.category}</span>
        </div>
        <h3 className="text-[15px] font-medium text-foreground">{issue.title}</h3>
        <p className="max-w-3xl text-[13px] leading-relaxed text-neutral-300">{issue.summary}</p>
        {issue.impact && (
          <p className="max-w-3xl text-[13px] leading-relaxed text-neutral-400">
            <span className="text-foreground">Impact.</span> {issue.impact}
          </p>
        )}
      </div>
      {issue.evidence && (
        <div className="border-t px-5 py-3">
          <EvidenceTable evidence={issue.evidence} caption={`Evidence for: ${issue.title}`} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-5 py-3 text-[13px]">
        <button
          type="button"
          onClick={() => onShowFix(issue.id)}
          className="inline-flex items-center gap-1.5 text-foreground underline-offset-4 hover:underline"
        >
          How to fix: {issue.fix.title}
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
        {issue.article && (
          <Link
            href={`/articles/${issue.article}`}
            className="text-neutral-400 underline-offset-4 hover:text-foreground hover:underline"
          >
            Read about this metric
          </Link>
        )}
      </div>
    </article>
  );
}

/** Issues tab: every finding with the numbers and rows from the profile that support it. */
export function IssuesPanel({ diagnosis, onShowFix }: { diagnosis: Diagnosis; onShowFix: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const { issues, passed, counts } = diagnosis;
  const shown = filter === "all" ? issues : issues.filter((i) => i.severity === filter);
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: issues.length },
    { key: "critical", label: "Critical", count: counts.critical },
    { key: "warning", label: "Warnings", count: counts.warning },
    { key: "info", label: "Info", count: counts.info },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          {issues.length === 0
            ? "Nothing in this profile crosses a threshold."
            : `${formatCount(issues.length)} findings, worst first. Each one only appears when the profile shows it.`}
        </p>
        {issues.length > 0 && (
          <div role="group" aria-label="Filter by severity" className="flex rounded-md border p-0.5 text-xs">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                disabled={f.count === 0}
                className={cn(
                  "rounded px-2.5 py-1 transition-colors disabled:opacity-40",
                  filter === f.key ? "bg-white/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label} <span className="num">{f.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.map((issue) => (
        <IssueCard key={issue.id} issue={issue} onShowFix={onShowFix} />
      ))}

      {passed.length > 0 && filter === "all" && (
        <section aria-labelledby="passed-title" className="rounded-xl border bg-card p-5">
          <h3 id="passed-title" className="mb-3 text-[15px] font-medium text-foreground">
            Passed <span className="num text-muted-foreground">{passed.length}</span>
          </h3>
          <ul className="grid gap-x-8 gap-y-2 text-[13px] md:grid-cols-2">
            {passed.map((p) => (
              <li key={p.id} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" strokeWidth={1.75} aria-hidden />
                <span>
                  <span className="text-foreground">{p.title}</span>
                  <span className="text-muted-foreground"> · {p.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
