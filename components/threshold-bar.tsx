import type { Thresholds } from "@/lib/articles";

/** Good / needs improvement / poor ruler, the site's millisecond-ruler signature applied to a metric. */
export function ThresholdBar({ short, thresholds }: { short: string; thresholds: Thresholds }) {
  return (
    <figure className="rounded-2xl border bg-card p-6">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <span className="text-[13px] text-muted-foreground">{short} thresholds</span>
        <span className="num text-[11px] text-muted-foreground">{thresholds.source}</span>
      </div>
      <div className="relative">
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
          <div className="w-[40%] bg-positive/80" />
          <div className="w-[30%] bg-warning/70" />
          <div className="w-[30%] bg-destructive/70" />
        </div>
        <span className="num absolute left-[40%] top-4 -translate-x-1/2 text-sm text-foreground">
          {thresholds.good}
        </span>
        <span className="num absolute left-[70%] top-4 -translate-x-1/2 text-sm text-foreground">
          {thresholds.poor}
        </span>
      </div>
      <figcaption className="mt-10 grid grid-cols-3 text-[13px]">
        <span className="text-positive">Good</span>
        <span className="pl-[10%] text-center text-warning">Needs improvement</span>
        <span className="text-right text-destructive">Poor</span>
      </figcaption>
    </figure>
  );
}
