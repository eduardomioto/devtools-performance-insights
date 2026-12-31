/**
 * Chart colours. One accent (amber), neutrals for context, status colours only for good/bad.
 *
 * Ordinal ramp validated with the dataviz palette validator on the card surface:
 *   node validate_palette.js "#7a4f0c,#b97a14,#f5a524" --ordinal --mode dark --surface "#0c0c0d" -> all checks pass
 */
export const chart = {
  surface: "#0c0c0d", // --card
  grid: "#1f1f22", // hairline, one step off the surface
  axis: "#2a2a2e", // baseline
  tick: "#8b8b92", // --muted-foreground, secondary ink
  ink: "#ededed", // primary ink
  track: "#161618", // empty bar / lane track

  accent: "#f5a524", // --signal: the series that matters
  context: "#5f5f66", // de-emphasised series (emphasis form)
  contextLight: "#8b8b92",

  /** Ordered stages (e.g. load -> compile -> instantiate, HTTP/1.1 -> 2 -> 3): dark -> bright amber. */
  ordinal3: ["#7a4f0c", "#b97a14", "#f5a524"] as const,

  status: {
    good: "#4cc38a",
    warning: "#f5c451",
    critical: "#e5484d",
  },
} as const;

/** Sequential single-hue fill for a 0..1 magnitude on the dark surface (heat strips). */
export function amberHeat(value: number): string {
  if (value <= 0) return chart.track;
  const alpha = 0.14 + 0.86 * Math.min(1, value);
  return `rgba(245, 165, 36, ${alpha.toFixed(3)})`;
}
