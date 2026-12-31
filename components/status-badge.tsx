import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { Rating } from "@/lib/web-vitals";
import type { Severity } from "@/lib/diagnostics";
import { cn } from "@/lib/utils";

const RATING = {
  good: { label: "Good", icon: CheckCircle2, className: "text-positive" },
  "needs-improvement": { label: "Needs improvement", icon: AlertTriangle, className: "text-warning" },
  poor: { label: "Poor", icon: XCircle, className: "text-destructive" },
} as const;

const SEVERITY = {
  critical: { label: "Critical", icon: XCircle, className: "text-destructive" },
  warning: { label: "Warning", icon: AlertTriangle, className: "text-warning" },
  info: { label: "Info", icon: Info, className: "text-neutral-400" },
} as const;

/** Status is never colour alone: every badge carries an icon and a word. */
export function RatingBadge({ rating, className }: { rating: Rating; className?: string }) {
  const r = RATING[rating];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", r.className, className)}>
      <r.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
      {r.label}
    </span>
  );
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const s = SEVERITY[severity];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", s.className, className)}>
      <s.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
      {s.label}
    </span>
  );
}

export const severityIcon = (severity: Severity) => SEVERITY[severity];
