import type { CausalitySummary } from "@/lib/causality-store";

/**
 * One row for "all the data" and one row for each level of Z. Each row shows
 * the average outcome in the X = 0 and X = 1 groups, with a bar for the gap
 * between them. The page uses this to show why the structure matters: a real
 * overall gap that vanishes within levels of Z is a pipe; a gap that appears
 * only within levels is a collider; and so on.
 */
export function StratifiedComparison({
  summary,
  x0,
  x1,
  yLabel,
}: {
  summary: CausalitySummary;
  x0: string;
  x1: string;
  yLabel: string;
}) {
  const fmt = (v: number) =>
    Number.isFinite(v) ? v.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—";

  const gaps = summary.groups.map((g) => Math.abs(g.mean1 - g.mean0));
  const maxGap = Math.max(...gaps, 1e-9);

  return (
    <figure className="mt-4 space-y-5 rounded-lg border border-line bg-surface p-4">
      {summary.groups.map((g, i) => {
        const gap = g.mean1 - g.mean0;
        const widthPct = (Math.abs(gap) / maxGap) * 100;
        return (
          <div key={g.label}>
            <p className="text-sm font-semibold">
              {i === 0 ? "All data" : g.label}
              <span className="ml-2 font-normal text-muted">
                ({g.n0 + g.n1} rows)
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="min-w-28 tabular-nums">
                <span className="text-muted">{x0}: </span>
                {fmt(g.mean0)}
              </span>
              <div className="relative h-3 min-w-40 flex-1 rounded bg-paper">
                <div
                  className="absolute top-0 h-3 rounded bg-accent"
                  style={{
                    width: `${Math.max(widthPct, gap === 0 ? 0 : 4)}%`,
                    opacity: i === 0 ? 0.9 : 0.65,
                  }}
                />
              </div>
              <span className="min-w-28 text-right tabular-nums">
                <span className="text-muted">{x1}: </span>
                {fmt(g.mean1)}
              </span>
              <span className="min-w-24 text-right font-semibold tabular-nums text-accent">
                gap {gap >= 0 ? "+" : ""}
                {fmt(gap)}
              </span>
            </div>
          </div>
        );
      })}
      <figcaption className="border-t border-line pt-3 text-sm text-muted">
        Overall gap in {yLabel}: {fmt(summary.naive)}. Stratified (weighted) gap:{" "}
        {fmt(summary.stratified)}.
      </figcaption>
    </figure>
  );
}
