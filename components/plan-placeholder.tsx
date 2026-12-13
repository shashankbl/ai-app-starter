/**
 * What the plan panel shows before there's a plan: an empty state, or
 * placeholder cards while Gemini is writing one.
 */
export function PlanPlaceholder({ loading = false }: { loading?: boolean }) {
  if (!loading) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-slate-950/30 p-8 text-center backdrop-blur-sm">
        <p aria-hidden="true" className="text-3xl">
          🗺️
        </p>
        <p className="mt-3 text-lg font-medium text-white">Your plan will appear here</p>
        <p className="mt-2 max-w-sm text-sm text-white/65">
          Fill in the form and click <span className="font-medium text-white/85">Plan my trip</span>.
          You&apos;ll get one card per day, an estimated total against your budget, and tips.
        </p>
      </div>
    );
  }

  return (
    <div aria-busy="true">
      <p className="text-sm text-white/75">
        Four specialist planners are checking seasons, routes, budget and culture, then one writes your
        plan, then a reviewer checks the plan. This usually takes under a minute, and can take up to two.
      </p>
      <div aria-hidden="true" className="mt-4 space-y-4 motion-safe:animate-pulse">
        <div className="h-8 w-2/3 rounded-lg bg-white/15" />
        <div className="h-4 w-full rounded bg-white/10" />
        <div className="h-14 rounded-xl bg-white/10" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-3 rounded-xl border border-white/10 bg-slate-950/40 p-5">
            <div className="h-3 w-1/4 rounded bg-amber-300/30" />
            <div className="h-5 w-1/2 rounded bg-white/15" />
            <div className="h-3 w-full rounded bg-white/10" />
            <div className="h-3 w-5/6 rounded bg-white/10" />
            <div className="h-3 w-2/3 rounded bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
