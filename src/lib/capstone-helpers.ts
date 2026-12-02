/**
 * Challenge 5 helpers: types, the random draw for one DAG node, and the
 * summary numbers the decide route and the report page both need.
 */

export const RUNS = 10_000;

export type CapstoneProbe = {
  probeId: string;
  type: string;
  domain: string;
  yours?: boolean;
  scenario: {
    narrative: string;
    params: Record<string, unknown>;
    decisionRule: string;
  };
  history: Record<string, unknown>[];
  candidates: { id: string; label: string }[];
  limit: { atLeast: number; maxChance: number; plain: string };
  dag: {
    nodes: CapstoneNode[];
    edges: [string, string][];
  };
};

export type CapstoneNode = {
  id: string;
  plain: string;
  repeat: "once" | "daily" | "weekly" | "result";
  draw?: { type: string; mean: number | string; sd: number };
  basedOn?: number;
  option?: string;
  compute?: string;
};

export type Outcome = {
  typical: number;
  low: number;
  high: number;
  chanceShort: number;
};

export type CapstoneAnswer = {
  action: string;
  outcomes: Record<string, Outcome>;
  chanceActionBeatsOther: number;
  reasoning: string;
};

/** Deterministic RNG from a string seed (same seed → same sequence). */
export function seededRandom(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal01(rand: () => number): number {
  // Box–Muller
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Draw one sample for the DAG node with this id. For "daily"/"weekly" nodes
 * whose mean is another node's id, pass that node's drawn value as `center`.
 */
export function draw(
  probe: CapstoneProbe,
  rand: () => number,
  id: string,
  center?: number
): number {
  const node = probe.dag.nodes.find((n) => n.id === id);
  if (!node?.draw) {
    throw new Error(`draw(): no draw spec for node "${id}"`);
  }
  const mean =
    typeof center === "number"
      ? center
      : typeof node.draw.mean === "number"
        ? node.draw.mean
        : center ?? 0;
  return mean + node.draw.sd * normal01(rand);
}

/** Typical (median), 5%–95% range, and chance of falling short of `atLeast`. */
export function summarize(values: number[], atLeast: number): Outcome {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const at = (p: number) => sorted[Math.min(n - 1, Math.max(0, Math.floor(p * (n - 1))))];
  const short = values.filter((v) => v < atLeast).length;
  return {
    typical: at(0.5),
    low: at(0.05),
    high: at(0.95),
    chanceShort: short / n,
  };
}
