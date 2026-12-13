import { CityFactButton } from "@/components/city-fact-button";
import { Rangoli } from "@/components/rangoli";
import { TripPlanner } from "@/components/trip-planner";

type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone.
const changelog: ChangelogEntry[] = [
  {
    milestone: "M2",
    title: "AI trip plans",
    changes: [
      "\"Plan my trip\" asks Gemini for a day-by-day plan through /api/itinerary (key stays on the server)",
      "Replies must match the Itinerary schema and the number of days asked for",
      "Each day shown as a card: morning, afternoon, evening, travel and an estimated cost",
      "Estimated total compared to your budget, clearly marked as an estimate",
      "Friendly errors with Try again; your answers are always kept",
      "Split screen: trip form on the left, plan on the right (stacked on phones)",
      "\"Tell me about an Indian city\": a short AI fact about a random city, which also checks the Gemini connection",
    ],
  },
  {
    milestone: "M1",
    title: "Trip form",
    changes: [
      "Trip form: region or cities, month, 1–4 days, travellers, budget and interests",
      "Travellers grouped as kids (under 16), adults (16–65) and seniors (over 65)",
      "Budget shown with Indian digit grouping, e.g. ₹1,50,000",
      "Each field checked with a Zod schema, with what to fix shown next to it",
    ],
  },
  {
    milestone: "M0",
    title: "Placeholder app live",
    changes: [
      "Next.js, TypeScript and Tailwind starter, deployed on Vercel",
      "Gemini API key kept on the server, checked by /api/health",
      "Model ID set in one place: lib/model.ts",
      "Shared project rules for AI coding assistants",
      "Night-sky landing page with rangoli-inspired art",
      "\"Tell me a joke\" button to check the Gemini connection",
    ],
  },
];

export default function Home() {
  return (
    <main className="bg-palace-night relative flex-1 overflow-clip px-4 py-8 text-white sm:px-6 lg:py-10">
      {/* Decorative rangoli art, behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Rangoli className="absolute bottom-0 left-1/2 w-[150vmin] max-w-none -translate-x-1/2 translate-y-1/2 opacity-20 sm:w-[100vmin]" />
        <Rangoli className="absolute -left-20 -top-20 w-52 opacity-15 sm:-left-28 sm:-top-28 sm:w-80" />
        <Rangoli className="absolute -right-20 -top-20 w-52 opacity-15 sm:-right-28 sm:-top-28 sm:w-80" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl">
        <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-amber-300">
              AI Developers Workshop
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              India Trip Planner
            </h1>
          </div>
          <p className="text-sm text-white/70 sm:max-w-xs sm:text-right">
            A multi-agent assistant that plans realistic trips across India.
          </p>
        </header>

        <TripPlanner />

        <section aria-labelledby="about" className="mx-auto mt-24 max-w-xl">
          <h2
            id="about"
            className="text-center text-sm font-medium uppercase tracking-widest text-white/60"
          >
            About this app
          </h2>

          <CityFactButton />

          <h3 className="mt-12 text-sm font-medium uppercase tracking-widest text-white/60">
            Changelog
          </h3>
          <ol className="mt-4 space-y-4">
            {changelog.map((entry) => (
              <li
                key={entry.milestone}
                className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <p className="flex items-baseline gap-3">
                  <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
                    {entry.milestone}
                  </span>
                  <span className="font-medium">{entry.title}</span>
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                  {entry.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
