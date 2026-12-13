import type { Metadata } from "next";
import Link from "next/link";
import { changelog } from "@/lib/changelog";

export const metadata: Metadata = {
  title: "Changelog · India Trip Planner",
  description: "What's new in the India Trip Planner, milestone by milestone.",
};

/** /changelog: every release note, newest first. Static, no AI calls. */
export default function ChangelogPage() {
  return (
    <main className="bg-palace-night flex-1 px-4 py-8 text-white sm:px-6 lg:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/"
          className="text-sm text-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
        >
          ← Back to the planner
        </Link>

        <header className="mt-6">
          <p className="text-xs font-medium uppercase tracking-widest text-amber-300">
            India Trip Planner
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Changelog</h1>
          <p className="mt-2 text-sm text-white/70">What changed, milestone by milestone. Newest first.</p>
        </header>

        <ol className="mt-8 space-y-4">
          {changelog.map((entry) => (
            <li
              key={entry.milestone}
              className="break-words rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
            >
              <h2 className="flex items-baseline gap-3">
                <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
                  {entry.milestone}
                </span>
                <span className="font-medium">{entry.title}</span>
              </h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                {entry.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
