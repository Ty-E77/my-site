import Link from "next/link";
import { profile } from "@/profile";
import { Guestbook } from "@/components/Guestbook";

/**
 * Your home page. It's already personalized: everything here reads from
 * src/profile.ts. The portfolio section lists live decision services.
 */

const SERVICES = [
  {
    lane: 2,
    title: "Reasoning & Uncertainty",
    href: "/reasoning",
    blurb: "Checks arguments, updates odds after a test, and reads simple bet payoffs.",
  },
  {
    lane: 3,
    title: "Decision Simulator",
    href: "/simulator",
    blurb: "Picks the yearly stake that leaves the typical investor with the most money.",
  },
  {
    lane: 4,
    title: "Causality Audit",
    href: "/causality",
    blurb: "Says whether a pattern is a real cause, and whether to split the data.",
  },
  {
    lane: 5,
    title: "Capstone: pricing report",
    href: "/capstone",
    blurb: "Tells the product team to charge $19 a month so profit stays above the floor.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        {profile.tagline}
      </p>
      <h1 className="mt-3 text-5xl font-bold tracking-tight">{profile.displayName}</h1>
      <p className="mt-5 max-w-prose text-lg text-muted">{profile.bio}</p>

      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight">Live decision services</h2>
        <p className="mt-2 max-w-prose text-muted">
          Four live decision services, one per lane.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <li key={s.lane} className="rounded-xl border border-line bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                Lane {s.lane}
              </p>
              <h3 className="mt-1 font-bold">
                <Link href={s.href} className="transition hover:text-accent">
                  {s.title}
                </Link>
              </h3>
              <p className="mt-1.5 text-sm text-muted">{s.blurb}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight">Guestbook</h2>
        <p className="mt-2 max-w-prose text-muted">
          Signed entries live in my own database: proof this site does a real round-trip.
        </p>
        <Guestbook />
      </section>
    </main>
  );
}
