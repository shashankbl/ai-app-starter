import type { Metadata } from "next";
import Link from "next/link";
import { AGENTS_LIVE, AgentFlowchart } from "@/components/agent-flowchart";

export const metadata: Metadata = {
  title: "How it works · India Trip Planner",
  description: "How the India Trip Planner turns your answers into a plan, where its information comes from, and what happens to your details.",
};

/*
 * Everything on this page describes what the app does today. When a spec
 * changes how the app works, it should update this page too.
 */

const STEPS = [
  {
    title: "You describe your trip",
    text: "Where you're going, the month (and a start date if you know it), how many days, who's travelling, your budget in rupees and what you enjoy.",
  },
  {
    title: "Our server checks it",
    text: "The form is checked in your browser and again on our server, so only complete, sensible trips go any further.",
  },
  {
    title: "Specialist agents plan it",
    text: "Four AI agents work at the same time on the season, the route, the budget and the culture. A composer writes the day-by-day plan from their notes, and a reviewer checks it; if it finds problems, the plan is revised once before you see it.",
  },
  {
    title: "You get day cards",
    text: "One card per day with morning, afternoon and evening, travel and an estimated cost, plus the total against your budget and some tips. With a start date within 16 days, each card also shows that day's weather forecast.",
  },
] as const;

const FEATURES = [
  {
    icon: "🗺️",
    title: "Your trip plan",
    text: "Fill in the form and click Plan my trip. It usually takes under a minute, and can take up to two. Add a start date to see each day's forecast. Change any answer and plan again: the form keeps what you typed.",
  },
  {
    icon: "💬",
    title: "Ask about your trip",
    text: "Once you have a plan, ask follow-up questions beside it. Answers appear as they're written, and Stop ends one early. A new plan starts a fresh chat.",
  },
  {
    icon: "💱",
    title: "Show prices in",
    text: "See your budget and the plan's costs in one of seven currencies as well as rupees. Switching currency doesn't re-plan anything.",
  },
  {
    icon: "🏙️",
    title: "Tell me about an Indian city",
    text: "A short AI-written fact about a city picked at random from 20. It's also a quick way to check the planner can reach Gemini.",
  },
] as const;

const SOURCES = [
  {
    what: "Plans, chat answers and city facts",
    source: "Google Gemini (AI), written when you ask",
    trust: "A good starting point, not the final word. AI can be confidently wrong.",
  },
  {
    what: "Costs in rupees",
    source: "Gemini's estimates",
    trust: "Rough estimates for your whole group, never quoted prices.",
  },
  {
    what: "Road distances and driving times",
    source: "OSRM road routes (free), checked by our server",
    trust: "Real distances, but times assume empty roads: real journeys usually take longer.",
  },
  {
    what: "Train and flight times, and the best season",
    source: "Gemini's general knowledge",
    trust: "Approximate. Check timetables and the weather before you book.",
  },
  {
    what: "Weather on the day cards",
    source: "Open-Meteo forecast (free), fetched by our server",
    trust: "A real forecast, only for trips within 16 days. Forecasts change, so check again before you go.",
  },
  {
    what: "Exchange rates",
    source: "European Central Bank reference rates, via Frankfurter",
    trust: "Updated once per working day, not live. Converted prices are estimates.",
  },
] as const;

/** /how-it-works: a plain-words guide to the app. Static, no AI calls. */
export default function HowItWorksPage() {
  return (
    <main className="bg-palace-night flex-1 px-4 py-8 text-white sm:px-6 lg:py-10">
      <div className="mx-auto w-full max-w-4xl">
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
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h1>
          <p className="mt-2 max-w-2xl text-white/75">
            From your answers to a day-by-day plan, and what happens along the way.
          </p>
        </header>

        <section aria-labelledby="steps" className="mt-10">
          <h2 id="steps" className={sectionHeading}>
            From your answers to your plan
          </h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="relative break-words rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <p className="font-mono text-xs font-semibold text-amber-300">Step {i + 1}</p>
                <h3 className="mt-1 font-medium">{step.title}</h3>
                <p className="mt-2 text-sm text-white/75">{step.text}</p>
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-3.5 top-1/2 hidden -translate-y-1/2 text-amber-300/70 lg:block"
                  >
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-white/60">
            Your browser only ever talks to our own server. The key that unlocks Gemini stays on the
            server and is never sent to your browser.
          </p>
        </section>

        <section aria-labelledby="thinking" className="mt-12">
          <h2 id="thinking" className={sectionHeading}>
            How the planner thinks
          </h2>
          <p className="mt-3 max-w-2xl text-white/80">
            The planner is a team of AI agents. Several specialists work at the same time, each with its
            own tools; one composer combines their work; then a critic reviews the plan, and the composer
            fixes it once if needed. Code checks the result at every step.
            Open <span className="font-medium text-white">How this plan was made</span> under any plan to
            see what each one decided.
          </p>
          {!AGENTS_LIVE && (
            <p className="mt-3 max-w-2xl rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/75">
              <span className="font-medium text-white">Today:</span> one Gemini call writes the whole plan
              (step 3 above), then code adds each day&apos;s forecast with getWeather. The boxes marked{" "}
              <span className="font-medium text-white">Coming in M4</span> are being built and will replace the
              single call.
            </p>
          )}
          <div className="mt-5">
            <AgentFlowchart />
          </div>
        </section>

        <section aria-labelledby="features" className="mt-12">
          <h2 id="features" className={sectionHeading}>
            What you can do
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="break-words rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <h3 className="font-medium">
                  <span aria-hidden="true" className="mr-2">
                    {feature.icon}
                  </span>
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm text-white/75">{feature.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sources" className="mt-12">
          <h2 id="sources" className={sectionHeading}>
            Where the information comes from
          </h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-white/15 bg-slate-950/40 backdrop-blur-sm">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-white/60">
                <tr>
                  <th scope="col" className="w-[28%] px-3 py-2.5 font-medium sm:px-4">What</th>
                  <th scope="col" className="w-[32%] px-3 py-2.5 font-medium sm:px-4">Comes from</th>
                  <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">How far to trust it</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 align-top">
                {SOURCES.map((row) => (
                  <tr key={row.what}>
                    <th scope="row" className="break-words px-3 py-3 font-medium sm:px-4">{row.what}</th>
                    <td className="break-words px-3 py-3 text-white/80 sm:px-4">{row.source}</td>
                    <td className="break-words px-3 py-3 text-white/70 sm:px-4">{row.trust}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="good-to-know" className="mt-12">
          <h2 id="good-to-know" className={sectionHeading}>
            Good to know
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-white/80">
            <li>Every cost and travel time is an estimate. Check prices, timetables, opening hours and visa rules before you book.</li>
            <li>AI can be wrong, and sounds sure of itself even when it is. Treat the plan as a well-informed first draft.</li>
            <li>
              To keep the free services available for everyone, each visitor can plan 5 trips, ask 20 chat
              questions and get 10 city facts every 10 minutes. If a plan takes too long, you&apos;ll get a
              message to try again rather than waiting forever.
            </li>
            <li>
              Nothing is saved. There are no accounts and no database: refreshing the page starts over, and a
              new plan clears the chat.
            </li>
            <li>
              Your trip details and chat questions are sent to Google&apos;s Gemini to write the answers, under
              Google&apos;s Gemini API terms. Please don&apos;t type anything private into the notes or the chat.
            </li>
            <li>
              For the weather and road routes, Open-Meteo and OSRM receive the cities in your plan (or their
              map coordinates) and your trip dates, nothing else.
              Looking up exchange rates sends nothing about you: it&apos;s the same request for everyone.
            </li>
          </ul>
        </section>

        <p className="mt-12 text-sm text-white/60">
          Want to know what changed recently? See the{" "}
          <Link
            href="/changelog"
            className="font-medium text-amber-300 underline-offset-4 hover:text-amber-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            changelog
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

const sectionHeading = "text-sm font-medium uppercase tracking-widest text-white/60";
