/**
 * The "How the planner thinks" flowchart on /how-it-works: specialist agents
 * working at the same time, the tools they call, a composer, and code checks.
 * Plain HTML (no chart library), so it's real text, reads in order for
 * screen readers, and runs top to bottom on phones.
 *
 * Keep it true: when spec 5 (m4-composer.md) switches the agents on, set
 * AGENTS_LIVE to true and the "Coming in M4" badges become "Live".
 */

const AGENTS_LIVE = true;

type Kind = "step" | "agent" | "tool" | "service" | "code";
type Status = "live" | "coming";

const KIND_STYLES: Record<Kind, { box: string; label: string }> = {
  step: { box: "border-white/25 bg-white/5", label: "You see" },
  agent: { box: "border-amber-300/60 bg-amber-300/10", label: "Agent (Gemini)" },
  tool: { box: "border-sky-300/50 bg-sky-400/10", label: "Tool" },
  service: { box: "border-violet-300/50 bg-violet-400/10", label: "Outside service" },
  code: { box: "border-emerald-300/50 bg-emerald-400/10", label: "Code" },
};

const pipeline: Status = AGENTS_LIVE ? "live" : "coming";

type Node = { kind: Kind; title: string; detail?: string; status: Status };

const AGENTS: { agent: Node; uses: Node[]; brief: string }[] = [
  {
    agent: { kind: "agent", title: "Season agent", detail: "Rates the month for each place and suggests what to pack", status: pipeline },
    uses: [
      { kind: "tool", title: "getWeather", detail: "Daily forecast for your dates, when the trip is within 16 days", status: pipeline },
      { kind: "tool", title: "geocodeCity", detail: "City name → coordinates and state", status: pipeline },
      { kind: "service", title: "Open-Meteo", detail: "Free forecast and place search", status: pipeline },
    ],
    brief: "Season brief",
  },
  {
    agent: { kind: "agent", title: "Logistics agent", detail: "Chooses the city for each day, how you travel and the pace", status: pipeline },
    uses: [
      { kind: "tool", title: "getTravelTime", detail: "Distance and time for each leg", status: pipeline },
      { kind: "tool", title: "geocodeCity", detail: "City name → coordinates and state", status: pipeline },
      { kind: "service", title: "OSRM", detail: "Free road routes: no-traffic driving times", status: pipeline },
      { kind: "code", title: "Reference data", detail: "Reviewed train and flight times (being collected)", status: pipeline },
    ],
    brief: "Logistics brief",
  },
  {
    agent: { kind: "agent", title: "Budget agent", detail: "Splits each day's money between stay, food, transport and activities", status: pipeline },
    uses: [
      { kind: "code", title: "Arithmetic", detail: "Code works out the daily budget and turns the split into rupees, so it always adds up", status: pipeline },
    ],
    brief: "Budget brief",
  },
  {
    agent: { kind: "agent", title: "Culture agent", detail: "Experiences for your interests, festivals, etiquette and food", status: pipeline },
    uses: [],
    brief: "Culture brief",
  },
];

/** One box in the chart. */
function Box({ node, className = "" }: { node: Node; className?: string }) {
  const style = KIND_STYLES[node.kind];
  return (
    <div className={`break-words rounded-lg border px-3 py-2.5 ${style.box} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-white/55">{style.label}</span>
        <StatusBadge status={node.status} />
      </div>
      <p className={`mt-1 font-medium ${node.kind === "tool" ? "font-mono text-sm" : ""}`}>{node.title}</p>
      {node.detail && <p className="mt-0.5 text-xs text-white/70">{node.detail}</p>}
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return status === "live" ? (
    <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[0.65rem] font-semibold text-emerald-200">Live</span>
  ) : (
    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-semibold text-white/70">Coming in M4</span>
  );
}

/** A downward arrow between stages, with an optional caption. Decorative. */
function Down({ caption }: { caption?: string }) {
  return (
    <div aria-hidden="true" className="flex flex-col items-center py-2 text-amber-300/80">
      <span className="text-lg leading-none">↓</span>
      {caption && <span className="mt-1 text-center text-xs text-white/55">{caption}</span>}
    </div>
  );
}

export function AgentFlowchart() {
  return (
    <div>
      {/* Legend */}
      <ul aria-label="What the boxes mean" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/75">
        {(Object.keys(KIND_STYLES) as Kind[]).map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`inline-block h-3 w-3 rounded-sm border ${KIND_STYLES[kind].box}`} />
            {KIND_STYLES[kind].label}
          </li>
        ))}
      </ul>

      <ol aria-label="How a plan is made, step by step" className="mt-5 rounded-xl border border-white/15 bg-slate-950/40 p-4 backdrop-blur-sm sm:p-6">
        <li className="mx-auto grid max-w-xl gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <Box node={{ kind: "step", title: "Trip form", detail: "Where, when, who, budget and interests", status: "live" }} />
          <span aria-hidden="true" className="hidden text-amber-300/80 sm:block">→</span>
          <Box node={{ kind: "code", title: "Our server checks it", detail: "Same rules as the form, checked again", status: "live" }} />
        </li>

        <li>
          <Down caption="Four specialist agents start at the same time" />
          <ul aria-label="The four specialist agents" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AGENTS.map(({ agent, uses, brief }) => (
              <li key={agent.title} className="flex flex-col rounded-xl border border-white/10 p-2.5">
                <Box node={agent} />
                {uses.length > 0 ? (
                  <>
                    <p className="mt-2 text-center text-xs text-white/50">uses</p>
                    <ul aria-label={`${agent.title} uses`} className="mt-1 space-y-1.5">
                      {uses.map((node) => (
                        <li key={node.title}>
                          <Box node={node} />
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-2 text-center text-xs text-white/50">No tools: Gemini&apos;s own knowledge</p>
                )}
                <p className="mt-auto pt-2 text-center text-xs font-medium text-amber-200">→ {brief}</p>
              </li>
            ))}
          </ul>
        </li>

        <li className="mx-auto max-w-md">
          <Down caption="All four briefs go to the composer" />
          <Box node={{ kind: "agent", title: "Composer", detail: "Writes the day-by-day plan from the four briefs", status: pipeline }} />
        </li>

        <li className="mx-auto max-w-md">
          <Down />
          <Box
            node={{
              kind: "code",
              title: "Code checks the plan",
              detail: "Exactly the days you asked for; each day's city and travel copied from the Logistics route",
              status: pipeline,
            }}
          />
        </li>

        <li className="mx-auto max-w-md">
          <Down />
          <Box
            node={{
              kind: "agent",
              title: "Critic agent",
              detail: "Reviews the plan on 8 checks (3 settled by code); code decides pass or fix",
              status: pipeline,
            }}
          />
          <p className="mt-2 rounded-lg border border-dashed border-amber-300/40 px-3 py-2 text-center text-xs text-amber-100/90">
            <span aria-hidden="true">↺ </span>
            Problems found? The composer revises the plan <span className="font-semibold">once</span> with the
            fixes, then it stops: no second review. If time is short, the fixes are shown as notes instead.
          </p>
        </li>

        <li className="mx-auto max-w-xl">
          <Down />
          <div className="grid gap-3 sm:grid-cols-2">
            <Box node={{ kind: "step", title: "Day cards", detail: "One card per day, with the forecast when the trip is within 16 days", status: "live" }} />
            <Box node={{ kind: "step", title: "How this plan was made", detail: "What each agent decided", status: pipeline }} />
          </div>
        </li>
      </ol>
    </div>
  );
}

export { AGENTS_LIVE };
