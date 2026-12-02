import { ComingSoon } from "@/components/ComingSoon";
import { loadLatest } from "@/lib/capstone-store";
import { simulateAll } from "@/lib/capstone-simulate";
import type { CapstoneNode, CapstoneProbe, Outcome } from "@/lib/capstone-helpers";

export const metadata = { title: "Capstone: Pricing Decision" };

// Freshness: re-render on every request so the report matches the latest answer.
export const dynamic = "force-dynamic";

const money = (v: number) =>
  `$${Math.round(v).toLocaleString("en-US")}`;

const shortName = (id: string): string => {
  if (id.startsWith("avg-signups-")) return `Avg signups at $${id.replace("avg-signups-", "")}`;
  if (id.startsWith("signups-")) return `Daily signups at $${id.replace("signups-", "")}`;
  if (id.startsWith("profit-price-")) return `Profit at $${id.replace("profit-price-", "")}`;
  return id;
};

/** Pricing DAG order: two chains side by side, no crossing arrows. */
function orderedNodes(nodes: CapstoneNode[]) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const prices = [
    ...new Set(
      nodes
        .map((n) => n.id.match(/(?:avg-signups|signups|profit-price)-(\d+)/)?.[1])
        .filter(Boolean) as string[]
    ),
  ].sort((a, b) => Number(a) - Number(b));

  const once = prices.map((p) => byId[`avg-signups-${p}`]).filter(Boolean);
  const daily = prices.map((p) => byId[`signups-${p}`]).filter(Boolean);
  const result = prices.map((p) => byId[`profit-price-${p}`]).filter(Boolean);
  return { once, daily, result, numbered: [...once, ...daily, ...result] };
}

function histogram(values: number[], bins: number, lo: number, hi: number): number[] {
  const counts = Array(bins).fill(0);
  const span = hi - lo || 1;
  for (const v of values) {
    const t = Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / span) * bins)));
    counts[t] += 1;
  }
  return counts;
}

/** Cool vs warm so the two prices read as two options across every chart. */
const PRICE_COLORS = ["#5dade2", "#e8b04b"] as const;
const SHORTFALL = "#c45c5c";

function priceColor(index: number): string {
  return PRICE_COLORS[index % PRICE_COLORS.length];
}

function PriceKey({ labels }: { labels: string[] }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
      {labels.map((label, i) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ background: priceColor(i) }}
            aria-hidden
          />
          <span>
            <span className="font-semibold" style={{ color: priceColor(i) }}>
              {label}
            </span>
            {i === 0 ? " is blue" : i === 1 ? " is gold" : ""}
          </span>
        </span>
      ))}
    </p>
  );
}

function HistoryChart({ probe }: { probe: CapstoneProbe }) {
  const rows = probe.history as { price: number; signups: number }[];
  const prices = [...new Set(rows.map((r) => r.price))].sort((a, b) => a - b);
  const maxY = Math.max(...rows.map((r) => r.signups), 1);
  // Fewer y ticks so labels stay readable when the SVG shrinks on phones.
  const yTicks = [0, Math.round(maxY / 2), maxY];
  const pad = { l: 44, r: 16, t: 36, b: 44 };
  const W = 640;
  const H = 250;
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const groupW = innerW / prices.length;

  return (
    <div data-capstone="all-data-chart" data-points={rows.length}>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          className="min-w-[280px]"
          role="img"
          aria-label="Past days of signups by price"
        >
          {yTicks.map((tick) => {
            const y = pad.t + innerH * (1 - tick / maxY);
            return (
              <g key={tick}>
                <line
                  x1={pad.l}
                  y1={y}
                  x2={W - pad.r}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth={1}
                  opacity={0.1}
                />
                <text
                  x={pad.l - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted"
                  fontSize="11"
                  opacity={0.85}
                >
                  {tick}
                </text>
              </g>
            );
          })}
          <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} stroke="currentColor" opacity={0.3} />
          <line
            x1={pad.l}
            y1={H - pad.b}
            x2={W - pad.r}
            y2={H - pad.b}
            stroke="currentColor"
            opacity={0.3}
          />
          <text
            x={pad.l}
            y={pad.t - 14}
            className="fill-ink"
            fontSize="14"
            fontWeight="700"
          >
            Daily signups
          </text>

          {prices.map((price, gi) => {
            const group = rows.filter((r) => r.price === price);
            const color = priceColor(gi);
            const x0 = pad.l + gi * groupW;
            const mean = group.reduce((s, r) => s + r.signups, 0) / (group.length || 1);
            const meanY = pad.t + innerH * (1 - mean / maxY);
            const bandL = x0 + groupW * 0.18;
            const bandR = x0 + groupW * 0.82;
            return (
              <g key={price}>
                <rect
                  x={x0 + 8}
                  y={pad.t}
                  width={groupW - 16}
                  height={innerH}
                  fill={color}
                  opacity={0.06}
                  rx={8}
                />
                <line
                  x1={bandL}
                  y1={meanY}
                  x2={bandR}
                  y2={meanY}
                  stroke={color}
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  opacity={0.9}
                />
                {group.map((r, i) => {
                  const jitter = ((i * 17) % 7) - 3;
                  const x = x0 + ((i + 1) / (group.length + 1)) * groupW + jitter;
                  const y = pad.t + innerH * (1 - r.signups / maxY);
                  return (
                    <circle
                      key={`${price}-${i}`}
                      cx={x}
                      cy={y}
                      r={5}
                      fill={color}
                      stroke="currentColor"
                      strokeWidth={0.6}
                      opacity={0.92}
                    />
                  );
                })}
                <text
                  x={x0 + groupW / 2}
                  y={H - 18}
                  textAnchor="middle"
                  fill={color}
                  fontSize="16"
                  fontWeight="700"
                >
                  ${price}
                </text>
                <text
                  x={x0 + groupW / 2}
                  y={H - 3}
                  textAnchor="middle"
                  className="fill-muted"
                  fontSize="11"
                  opacity={0.9}
                >
                  {group.length} days, avg {mean.toFixed(0)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <PriceKey labels={prices.map((p) => `$${p}`)} />
    </div>
  );
}

function OutcomeChart({
  probe,
  results,
  outcomes,
}: {
  probe: CapstoneProbe;
  results: Record<string, number[]>;
  outcomes: Record<string, Outcome>;
}) {
  const all = probe.candidates.flatMap((c) => results[c.id] ?? []);
  const lo = Math.min(...all, probe.limit.atLeast);
  const hi = Math.max(...all, probe.limit.atLeast);
  const pad = { l: 12, r: 12, t: 40, b: 52 };
  const bins = 32;
  const rowH = 128;
  const W = 640;
  const H = pad.t + probe.candidates.length * rowH + pad.b;
  const innerW = W - pad.l - pad.r;
  const maxCount = Math.max(
    ...probe.candidates.flatMap((c) => histogram(results[c.id] ?? [], bins, lo, hi)),
    1
  );
  const xAt = (v: number) => pad.l + ((v - lo) / (hi - lo || 1)) * innerW;
  const unit = String(probe.scenario.params.unit ?? "profit");
  // Three ticks only: ends + floor. Midpoint crowded phones.
  const xTicks = [lo, probe.limit.atLeast, hi];

  const floorX = xAt(probe.limit.atLeast);
  // Keep the floor caption near the dashed line without covering the left price label.
  const floorLabelAnchor = floorX < W * 0.35 ? "start" : floorX > W * 0.65 ? "end" : "middle";
  const floorLabelX =
    floorLabelAnchor === "start" ? floorX + 6 : floorLabelAnchor === "end" ? floorX - 6 : floorX;
  const shortfallMidX = pad.l + Math.max(0, floorX - pad.l) / 2;

  return (
    <div data-capstone="outcome-chart">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          className="min-w-[280px]"
          role="img"
          aria-label="Simulated results for each price"
        >
          {/* Region labels sit on the chart: shortfall on the left, floor on the dashed line. */}
          <text
            x={shortfallMidX}
            y={18}
            textAnchor="middle"
            fill={SHORTFALL}
            fontSize="12"
            fontWeight="700"
          >
            Short of floor
          </text>
          <text
            x={floorLabelX}
            y={18}
            textAnchor={floorLabelAnchor}
            fill={SHORTFALL}
            fontSize="12"
            fontWeight="700"
          >
            Floor {money(probe.limit.atLeast)}
          </text>

          {probe.candidates.map((c, row) => {
            const counts = histogram(results[c.id] ?? [], bins, lo, hi);
            const color = priceColor(row);
            const y0 = pad.t + row * rowH;
            const barMax = rowH - 44;
            return (
              <g key={c.id}>
                <text x={pad.l} y={y0 - 10} fill={color} fontSize="16" fontWeight="700">
                  {c.label}
                </text>

                <rect
                  x={pad.l}
                  y={y0}
                  width={Math.max(0, floorX - pad.l)}
                  height={barMax}
                  fill={SHORTFALL}
                  opacity={0.08}
                />

                {counts.map((count, i) => {
                  const bw = innerW / bins;
                  const h = (count / maxCount) * barMax;
                  const binMid = lo + ((i + 0.5) / bins) * (hi - lo);
                  const short = binMid < probe.limit.atLeast;
                  return (
                    <rect
                      key={i}
                      x={pad.l + i * bw + 0.5}
                      y={y0 + barMax - h}
                      width={Math.max(bw - 1, 1)}
                      height={h}
                      fill={short ? SHORTFALL : color}
                      opacity={short ? 0.55 : 0.85}
                      rx={1}
                    />
                  );
                })}

                <line
                  x1={xAt(outcomes[c.id].typical)}
                  y1={y0}
                  x2={xAt(outcomes[c.id].typical)}
                  y2={y0 + barMax}
                  stroke="currentColor"
                  strokeWidth={2}
                />
                <line
                  x1={xAt(outcomes[c.id].typical) - 4}
                  y1={y0}
                  x2={xAt(outcomes[c.id].typical) + 4}
                  y2={y0}
                  stroke="currentColor"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          <line
            x1={floorX}
            y1={22}
            x2={floorX}
            y2={H - pad.b + 4}
            stroke={SHORTFALL}
            strokeDasharray="5 4"
            strokeWidth={1.6}
            opacity={0.95}
          />

          {xTicks.map((t, i) => (
            <text
              key={`${t}-${i}`}
              x={xAt(t)}
              y={H - 22}
              textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}
              className="fill-muted"
              fontSize="11"
              opacity={0.85}
            >
              {money(t)}
            </text>
          ))}
          <text
            x={pad.l + innerW / 2}
            y={H - 6}
            textAnchor="middle"
            className="fill-ink"
            fontSize="13"
            fontWeight="700"
          >
            {unit.charAt(0).toUpperCase() + unit.slice(1)}
          </text>
        </svg>
      </div>
      <ul className="mt-3 space-y-1 text-xs text-muted sm:text-sm">
        {probe.candidates.map((c, i) => {
          const shortIn100 = Math.round(outcomes[c.id].chanceShort * 100);
          return (
            <li key={c.id} className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold" style={{ color: priceColor(i) }}>
                {c.label}
              </span>
              <span>
                typical {money(outcomes[c.id].typical)}, short {shortIn100} in 100
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RecipeDag({ probe }: { probe: CapstoneProbe }) {
  const { once, daily, result, numbered } = orderedNodes(probe.dag.nodes);
  const indexOf = Object.fromEntries(numbered.map((n, i) => [n.id, i + 1]));
  const W = 720;
  const H = 360;
  // Oval nodes — same light-blue look as the causality DAGs.
  const rx = 88;
  const ry = 34;
  const rowY = [52, 170, 288];
  const colCx = (count: number, i: number) => {
    const gap = (W - count * rx * 2) / (count + 1);
    return gap + rx + i * (rx * 2 + gap);
  };
  const pos: Record<string, { cx: number; cy: number }> = {};
  once.forEach((n, i) => {
    pos[n.id] = { cx: colCx(once.length, i), cy: rowY[0] };
  });
  daily.forEach((n, i) => {
    pos[n.id] = { cx: colCx(daily.length, i), cy: rowY[1] };
  });
  result.forEach((n, i) => {
    pos[n.id] = { cx: colCx(result.length, i), cy: rowY[2] };
  });

  return (
    <div data-capstone="dag" data-nodes={probe.dag.nodes.length}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Recipe DAG for the pricing decision"
        className="rounded-lg bg-white text-black"
      >
        <defs>
          <marker id="capstone-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#111" />
          </marker>
        </defs>
        {probe.dag.edges.map(([from, to]) => {
          const a = pos[from];
          const b = pos[to];
          if (!a || !b) return null;
          const x1 = a.cx;
          const y1 = a.cy + ry;
          const x2 = b.cx;
          const y2 = b.cy - ry;
          return (
            <line
              key={`${from}-${to}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#111"
              strokeWidth={1.6}
              markerEnd="url(#capstone-arrow)"
            />
          );
        })}
        {numbered.map((n) => {
          const p = pos[n.id];
          const num = indexOf[n.id];
          // Column index: once/daily/result are laid out left→right by price.
          const col =
            once.findIndex((x) => x.id === n.id) >= 0
              ? once.findIndex((x) => x.id === n.id)
              : daily.findIndex((x) => x.id === n.id) >= 0
                ? daily.findIndex((x) => x.id === n.id)
                : result.findIndex((x) => x.id === n.id);
          const fill = col === 0 ? "#d6ecf8" : col === 1 ? "#f8e8c4" : "#f0f8ff";
          return (
            <g key={n.id}>
              <ellipse cx={p.cx} cy={p.cy} rx={rx} ry={ry} fill={fill} stroke="#111" strokeWidth={1.4} />
              <text
                x={p.cx}
                y={p.cy - 4}
                textAnchor="middle"
                fill="#111"
                fontSize="12"
                fontWeight="700"
              >
                {num}. {shortName(n.id)}
              </text>
              <text x={p.cx} y={p.cy + 14} textAnchor="middle" fill="#444" fontSize="10">
                ({n.repeat})
              </text>
            </g>
          );
        })}
      </svg>
      <ol
        className="mt-4 list-decimal space-y-2 border-t border-black/15 pt-4 pl-5 text-sm"
        style={{ color: "#334155" }}
      >
        {numbered.map((n) => (
          <li key={n.id}>
            <span className="font-semibold" style={{ color: "#0f172a" }}>
              {shortName(n.id)}.
            </span>{" "}
            {n.plain}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function CapstonePage() {
  const latest = await loadLatest();

  if (!latest) {
    return (
      <ComingSoon
        lane={5}
        title="Capstone: Live Decision Service"
        description="A full advocacy report on a pricing decision for the product team. Run npm run try-capstone once so this page has your saved problem."
      />
    );
  }

  const { probe, answer } = latest;
  const sim = simulateAll(probe);
  if (!sim) {
    return (
      <ComingSoon
        lane={5}
        title="Capstone: Live Decision Service"
        description="simulateRun() did not return results for this problem."
      />
    );
  }

  const reader = String(probe.scenario.params.reader ?? "the reader");
  const chosen = probe.candidates.find((c) => c.id === answer.action) ?? probe.candidates[0];
  const chosenOut = answer.outcomes[answer.action];
  const shortIn100 = Math.round(chosenOut.chanceShort * 100);
  const other = probe.candidates.find((c) => c.id !== answer.action)!;
  const otherOut = answer.outcomes[other.id];
  const otherShortIn100 = Math.round(otherOut.chanceShort * 100);
  const beatsIn100 = Math.round(answer.chanceActionBeatsOther * 100);
  const allowShortIn100 = Math.round(probe.limit.maxChance * 100);

  // How many past days sit under each price's average (from the recipe nodes).
  const daysBehind = (priceLabel: string) => {
    const price = priceLabel.replace(/\D/g, "");
    const node = probe.dag.nodes.find((n) => n.id === `avg-signups-${price}`);
    return typeof node?.basedOn === "number" ? node.basedOn : null;
  };
  const chosenDays = daysBehind(chosen.label);
  const otherDays = daysBehind(other.label);

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        Lane 5, capstone report
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Pricing decision for {reader}
      </h1>
      <p className="mt-4 max-w-prose text-muted">
        This report is for {reader}. You need to pick next month&apos;s subscription price (
        {chosen.label} or {other.label}) and stay above {money(probe.limit.atLeast)} in profit most
        months. {probe.limit.plain}
      </p>

      {/* 1. What should I do? */}
      <section className="mt-12">
        <h2 className="border-l-4 border-accent pl-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          What should I do?
        </h2>
        <p data-capstone="recommendation" className="mt-3 max-w-prose text-lg">
          Charge {chosen.label}. A typical month makes about {money(chosenOut.typical)} in profit, and
          only about {shortIn100} months in 100 fall short of your {money(probe.limit.atLeast)} floor.
        </p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-surface p-3">
            <dt className="text-muted">Option id</dt>
            <dd data-capstone="action" className="mt-1 font-semibold text-accent">
              {answer.action}
            </dd>
          </div>
          <div className="rounded-lg border border-line bg-surface p-3">
            <dt className="text-muted">Typical result</dt>
            <dd data-capstone="typical-result" className="mt-1 font-semibold text-accent">
              {money(chosenOut.typical)}
            </dd>
          </div>
          <div className="rounded-lg border border-line bg-surface p-3">
            <dt className="text-muted">Chance of falling short</dt>
            <dd data-capstone="chance-short" className="mt-1 font-semibold text-accent">
              {shortIn100} in 100
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. Why not the other option? */}
      <section className="mt-12">
        <h2 className="border-l-4 border-accent pl-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Why not the other option?
        </h2>
        <p className="mt-3 max-w-prose text-muted">
          {other.label} looks a little richer on a typical month ({money(otherOut.typical)} vs{" "}
          {money(chosenOut.typical)}), but it falls short of {money(probe.limit.atLeast)} about{" "}
          {otherShortIn100} months in 100. That is above your limit of {allowShortIn100} in 100.
          Choosing {chosen.label} means giving up that higher typical profit to avoid missing the
          floor that often.
        </p>
        <p className="mt-3 max-w-prose text-muted">
          Each row is one price. The bars show how often a simulated month landed in that band of
          profit. The dashed red line is your floor of {money(probe.limit.atLeast)}. More mass left
          of that line means falling short more often. The solid tick is that price&apos;s typical
          month.
        </p>
        <div className="mt-4 rounded-lg border border-line bg-surface p-4 text-ink">
          <OutcomeChart probe={probe} results={sim} outcomes={answer.outcomes} />
        </div>
        <div className="mt-6 overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-left text-muted">
                <th className="px-3 py-2.5 font-semibold">Option</th>
                <th className="px-3 py-2.5 font-semibold">Typical</th>
                <th className="px-3 py-2.5 font-semibold">Likely range</th>
                <th className="px-3 py-2.5 font-semibold">Short of floor</th>
              </tr>
            </thead>
            <tbody>
              {probe.candidates.map((c, i) => {
                const o = answer.outcomes[c.id];
                const isPick = c.id === answer.action;
                return (
                  <tr
                    key={c.id}
                    className="border-b border-line/60 last:border-0"
                    style={isPick ? { background: `${priceColor(i)}14` } : undefined}
                  >
                    <td className="px-3 py-2.5 font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ background: priceColor(i) }}
                          aria-hidden
                        />
                        <span style={{ color: priceColor(i) }}>{c.label}</span>
                        {isPick ? (
                          <span className="text-xs font-semibold text-accent">recommended</span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{money(o.typical)}</td>
                    <td className="px-3 py-2.5 tabular-nums">
                      {money(o.low)} to {money(o.high)}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      {Math.round(o.chanceShort * 100)} in 100
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. How sure can I be? */}
      <section className="mt-12">
        <h2 className="border-l-4 border-accent pl-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          How sure can I be?
        </h2>
        <p data-capstone="uncertainty" className="mt-3 max-w-prose text-muted">
          For {chosen.label}, nine months out of ten land between about {money(chosenOut.low)} and{" "}
          {money(chosenOut.high)} in profit. For {other.label}, that band is about{" "}
          {money(otherOut.low)} to {money(otherOut.high)}. In the same simulated month,{" "}
          {chosen.label} beats {other.label} about {beatsIn100} times in 100. The average behind{" "}
          {other.label}
          {otherDays != null ? ` rests on only ${otherDays} past days` : " rests on few past days"}.
          The average for {chosen.label}
          {chosenDays != null ? ` rests on ${chosenDays} days` : " has more history"}. Another month
          of days at {other.label} would tell us much more about whether that higher typical profit
          is real or just a thin sample.
        </p>
        <p className="mt-4 max-w-prose text-muted">
          The recommendation would flip if you lowered the floor so that falling short{" "}
          {otherShortIn100} months in 100 became acceptable, or if more days at {other.label} showed
          that price&apos;s profit from month to month is steadier than it looks with the thin
          history you have now.
        </p>
      </section>

      {/* 4. Where do these numbers come from? */}
      <section className="mt-12">
        <h2 className="border-l-4 border-accent pl-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Where do these numbers come from?
        </h2>
        <p className="mt-3 max-w-prose text-muted">{probe.scenario.narrative}</p>
        <p className="mt-3 max-w-prose text-muted">
          The choice is between {probe.candidates.map((c) => c.label).join(" and ")}. Profit per
          signup is the price minus the {money(Number(probe.scenario.params.unitCost))} cost to serve
          that subscriber for the month.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {probe.candidates.map((c, i) => (
            <li key={c.id} className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ background: priceColor(i) }}
                aria-hidden
              />
              <span className="font-semibold" style={{ color: priceColor(i) }}>
                {c.label}
              </span>
              <span className="text-muted">({c.id})</span>
              {c.id === answer.action ? (
                <span className="rounded bg-accent/15 px-1.5 py-0.5 text-xs font-semibold text-accent">
                  recommended
                </span>
              ) : null}
            </li>
          ))}
        </ul>

        <h3 className="mt-10 text-xl font-bold tracking-tight text-ink">The history</h3>
        <p className="mt-3 max-w-prose text-muted">
          Past days at {chosen.label} are plentiful
          {chosenDays != null ? ` (${chosenDays} days)` : ""}. Days at {other.label} are sparse
          {otherDays != null ? ` (only ${otherDays} days)` : ""}, so that higher price&apos;s average
          is still shaky. Every past day is one dot below, grouped by price.
        </p>
        <div className="mt-4 rounded-lg border border-line bg-surface p-4 text-ink">
          <HistoryChart probe={probe} />
        </div>

        <h3 className="mt-10 text-xl font-bold tracking-tight text-ink">The recipe</h3>
        <p className="mt-3 max-w-prose text-muted">
          One simulated month starts at the top averages, draws a signup count for each day in the
          middle row, then turns the month&apos;s signups into profit in the bottom ovals. There is
          one chain per price (
          {probe.candidates.map((c, i) => (
            <span key={c.id}>
              {i > 0 ? ", " : ""}
              <span style={{ color: priceColor(i) }}>{c.label}</span>
            </span>
          ))}
          ).
        </p>
        <div className="mt-4 rounded-lg border border-line bg-white p-4 text-ink">
          <RecipeDag probe={probe} />
        </div>
      </section>
    </main>
  );
}
