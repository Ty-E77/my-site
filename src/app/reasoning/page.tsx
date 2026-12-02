import { ComingSoon } from "@/components/ComingSoon";
import { loadLatest } from "@/lib/reasoning-store";
import { TwoWayTable } from "@/components/reasoning/TwoWayTable";
import { BernoulliFourViews } from "@/components/reasoning/BernoulliFourViews";

export const metadata = { title: "Reasoning & Uncertainty Service" };

/**
 * ── Challenge 2, step 5: the face ─────────────────────────────────────────
 * Why this page exists: an API decides, a page justifies. The grader reads
 * the three data-reasoning="..." numbers below and checks each one matches
 * the answer your API gave moments earlier. Everything else on the page is
 * for humans: the tables and views that show WHY each number is right.
 *
 * The wiring ships with the template. Your job when you take on Challenge 2:
 * run supabase/reasoning.sql, build the decide route, then make this page
 * yours. The TODO(yours) comments mark the sentences to rewrite in your own
 * words; the build guide (course book, end of Lane 2) explains every part.
 */

// Freshness contract: without this line, Next.js may serve a cached copy of
// this page, and the grader would see stale numbers seconds after your API
// answered. force-dynamic re-renders the page on every request.
export const dynamic = "force-dynamic";

export default async function ReasoningPage() {
  // The same rows your /api/reasoning/decide wrote via saveLatest().
  const { syllogism, plausibility, bernoulli } = await loadLatest();

  // Until the first probe arrives (or before Supabase is wired up), the
  // portfolio card keeps its honest placeholder.
  if (!syllogism && !plausibility && !bernoulli) {
    return (
      <ComingSoon
        lane={2}
        title="Reasoning & Uncertainty"
        description="A service that audits syllogisms, updates beliefs on base rates, and reads Bernoulli businesses. Built after Lane 2."
      />
    );
  }

  const syllogismTitle = syllogism
    ? `Latest verdict: ${String(syllogism.answer.verdict)}${
        typeof syllogism.answer.fallacy === "string" ? ` (${syllogism.answer.fallacy})` : ""
      }`
    : "Reasoning & Uncertainty";

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        Lane 2 · Live Decision Service
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">{syllogismTitle}</h1>
      <p className="mt-4 max-w-prose text-muted">
        Three tools in one place: check an argument, update odds after a test, and read a simple
        bet. Numbers below are from the last live API answer for each type.
      </p>

      {/* ── Latest syllogism audit ─────────────────────────────────────── */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold">Latest syllogism audit</h2>
        {syllogism ? (
          <div className="mt-3 max-w-prose">
            <p className="text-muted">
              Rule: if {String(syllogism.problem.rule?.if)}, then{" "}
              {String(syllogism.problem.rule?.then)}.
            </p>
            <p className="mt-1 text-muted">
              {String(syllogism.problem.observation?.statement)}{" "}
              {String(syllogism.problem.conclusion?.statement)}
            </p>
            <p className="mt-3 text-lg">
              Verdict:{" "}
              <strong data-reasoning="verdict" className="text-accent">
                {String(syllogism.answer.verdict)}
              </strong>
              {typeof syllogism.answer.fallacy === "string" && (
                <span className="text-muted"> ({syllogism.answer.fallacy})</span>
              )}
            </p>
            <p className="mt-2 max-w-prose text-sm text-muted">
              How I decided: I only look at the logic, not the story. &ldquo;If A, then
              B&rdquo; proves something in just two cases: A happened, or B didn&apos;t.
              Anything else proves nothing.
            </p>
          </div>
        ) : (
          <p className="mt-3 text-muted">No syllogism probe yet.</p>
        )}
      </section>

      {/* ── Latest plausibility update ─────────────────────────────────── */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold">Latest plausibility update</h2>
        {plausibility ? (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              The problem, exactly as the grader sent it
            </p>
            <p className="mt-1 max-w-prose text-muted">{String(plausibility.problem.scenario)}</p>
            <TwoWayTable
              baseRate={Number(plausibility.problem.baseRate)}
              hitRate={Number(plausibility.problem.hitRate)}
              falseAlarmRate={Number(plausibility.problem.falseAlarmRate)}
            />
            <p className="mt-3 text-lg">
              Posterior:{" "}
              <strong data-reasoning="posterior" className="text-accent">
                {Number(plausibility.answer.posterior).toFixed(3)}
              </strong>
            </p>
            <p className="mt-2 max-w-prose text-sm text-muted">
              Out of 100 flagged cases, about{" "}
              {Math.round(Number(plausibility.answer.posterior) * 100)} are real. The rest are
              false alarms.
            </p>
          </div>
        ) : (
          <p className="mt-3 text-muted">No plausibility probe yet.</p>
        )}
      </section>

      {/* ── Latest Bernoulli read ──────────────────────────────────────── */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold">Latest Bernoulli read: four views</h2>
        {bernoulli ? (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              The problem, exactly as the grader sent it
            </p>
            <p className="mt-1 max-w-prose text-muted">{String(bernoulli.problem.scenario)}</p>
            <BernoulliFourViews
              theta={Number(bernoulli.problem.theta)}
              onSuccess={Number(bernoulli.problem.payoffs?.onSuccess)}
              onFailure={Number(bernoulli.problem.payoffs?.onFailure)}
            />
            <p className="mt-4 text-lg">
              Expected payoff:{" "}
              <strong data-reasoning="expected-value" className="text-accent">
                {Number(bernoulli.answer.expectedValue).toFixed(2)}
              </strong>
              <span className="ml-3 text-base text-muted">
                P(X = {String(bernoulli.problem.probabilityOf)}) ={" "}
                {Number(bernoulli.answer.probabilityStatement).toFixed(2)}
              </span>
            </p>
            <p className="mt-2 max-w-prose text-sm text-muted">
              {Number(bernoulli.answer.expectedValue).toFixed(2)} is the average payoff over
              many tries. One try pays either{" "}
              {Number(bernoulli.problem.payoffs?.onSuccess).toFixed(2)} or{" "}
              {Number(bernoulli.problem.payoffs?.onFailure).toFixed(2)}, not the average.
            </p>
          </div>
        ) : (
          <p className="mt-3 text-muted">No Bernoulli probe yet.</p>
        )}
      </section>
    </main>
  );
}
