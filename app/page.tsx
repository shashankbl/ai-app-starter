import Link from "next/link";
import { CityFactButton } from "@/components/city-fact-button";
import { Rangoli } from "@/components/rangoli";
import { TripPlanner } from "@/components/trip-planner";

export default function Home() {
  return (
    <main className="bg-palace-night relative flex-1 overflow-clip px-4 py-8 text-white sm:px-6 lg:py-10">
      {/* Decorative rangoli art, behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Rangoli className="absolute bottom-0 left-1/2 w-[150vmin] max-w-none -translate-x-1/2 translate-y-1/2 opacity-20 sm:w-[100vmin]" />
        <Rangoli className="absolute -left-20 -top-20 w-52 opacity-15 sm:-left-28 sm:-top-28 sm:w-80" />
        <Rangoli className="absolute -right-20 -top-20 w-52 opacity-15 sm:-right-28 sm:-top-28 sm:w-80" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl xl:max-w-[90rem]">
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
        </section>

        <footer className="mt-24 border-t border-white/10 pt-6 text-center text-xs text-white/55">
          India Trip Planner · AI Developers Workshop ·{" "}
          <Link
            href="/changelog"
            className="font-medium text-amber-300 underline-offset-4 hover:text-amber-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            Changelog
          </Link>{" "}
          ·{" "}
          <Link
            href="/how-it-works"
            className="font-medium text-amber-300 underline-offset-4 hover:text-amber-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            How it works
          </Link>
        </footer>
      </div>
    </main>
  );
}
