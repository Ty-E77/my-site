import { RUNS, draw, seededRandom, type CapstoneProbe } from "@/lib/capstone-helpers";

/**
 * Challenge 5: the simulation behind your decision service and your report.
 *
 * simulateAll() is finished. Your job is simulateRun() — one possible period
 * under the recipe for YOUR domain (pricing).
 */

/**
 * TODO(yours): Step 4b of the build guide. Run the problem's recipe
 * (probe.dag) once and return both options' results for that run, keyed by
 * option id, for example { "price-19": 28100, "price-29": 30420 }.
 * - Draw every "once" node one time.
 * - Draw every "daily" or "weekly" node once per day or week of the period
 *   (probe.scenario.params.periodLength), using the "once" value it is centered on.
 * - Work out each "result" node as its `compute` text says.
 * draw(probe, rand, id, center) does one draw for you.
 */
export function simulateRun(probe: CapstoneProbe, rand: () => number): Record<string, number> | null {
  const days = Number(probe.scenario.params.periodLength);
  const unitCost = Number(probe.scenario.params.unitCost);

  // Pricing: for each price option, draw the average once, then a signup
  // count each day around that average, then profit = (price − cost) × total signups.
  const results: Record<string, number> = {};
  for (const c of probe.candidates) {
    const price = Number(String(c.id).replace(/^price-/, ""));
    if (!Number.isFinite(price)) return null;

    const avg = draw(probe, rand, `avg-signups-${price}`);
    let totalSignups = 0;
    for (let d = 0; d < days; d++) {
      totalSignups += draw(probe, rand, `signups-${price}`, avg);
    }
    results[c.id] = (price - unitCost) * totalSignups;
  }
  return results;
}

/** Run the recipe RUNS times and collect every option's results. */
export function simulateAll(probe: CapstoneProbe): Record<string, number[]> | null {
  const rand = seededRandom(String(probe.probeId));
  const out: Record<string, number[]> = {};
  for (const c of probe.candidates) out[c.id] = [];

  for (let i = 0; i < RUNS; i++) {
    const one = simulateRun(probe, rand);
    if (!one) return null;
    for (const c of probe.candidates) {
      const v = one[c.id];
      if (typeof v !== "number" || !Number.isFinite(v)) return null;
      out[c.id].push(v);
    }
  }
  return out;
}
