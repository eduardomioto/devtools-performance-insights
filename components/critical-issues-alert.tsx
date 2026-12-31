"use client";

import { ArrowRight, XCircle } from "lucide-react";
import type { Diagnosis } from "@/lib/diagnostics";

interface CriticalIssuesAlertProps {
  diagnosis: Diagnosis;
  onViewDetails: (issueId?: string) => void;
}

/** Banner for critical findings only, naming them so the reader knows what is wrong before clicking. */
export function CriticalIssuesAlert({ diagnosis, onViewDetails }: CriticalIssuesAlertProps) {
  const critical = diagnosis.issues.filter((i) => i.severity === "critical");
  if (critical.length === 0) return null;

  return (
    <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/[0.06] px-5 py-4">
      <div className="flex items-start gap-3">
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" strokeWidth={1.75} aria-hidden />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm text-foreground">
            <span className="num font-medium">{critical.length}</span> critical{" "}
            {critical.length === 1 ? "issue" : "issues"}
          </p>
          <ul className="space-y-1 text-[13px]">
            {critical.map((issue) => (
              <li key={issue.id}>
                <button
                  type="button"
                  onClick={() => onViewDetails(issue.id)}
                  className="inline-flex items-center gap-1.5 text-left text-neutral-300 underline-offset-4 hover:text-foreground hover:underline"
                >
                  {issue.title}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
