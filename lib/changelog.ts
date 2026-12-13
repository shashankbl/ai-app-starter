/**
 * Release notes shown on /changelog.
 */

export type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone or spec.
export const changelog: ChangelogEntry[] = [
  {
    milestone: "M4",
    title: "Specialist planners",
    changes: [
      "Plans are now made by four specialist agents working at the same time (season, route, budget, culture), then a composer writes the day-by-day plan from their briefs",
      "Agents use tools: getWeather (Open-Meteo forecasts) and getTravelTime (OSRM road routes); code checks every route and does every sum",
      "\"How this plan was made\" under each plan shows what every agent decided",
      "A critic agent reviews every plan on 8 checks (3 settled by code); if it finds problems, the composer revises the plan once, and the Review section shows what changed",
      "More time for each plan (up to two minutes), so the reviewer's fixes are applied more often instead of shown as notes",
      "Fewer failed plans: more room for each agent's answer, forgiving checks on nice-to-have details, and a safe log line naming the cause when an agent does fail",
      "Optional start date in the trip form; picking it sets the month to match",
      "\"How it works\" page, linked from the footer: the steps from form to plan, where the information comes from, and what happens to your details",
      "Weather forecast on each day card when your trip starts within 16 days (Open-Meteo, fetched by code, never retyped by the model)",
      "Fair-use limits: 5 plans, 20 chat questions and 10 city facts per visitor every 10 minutes, with a friendly message when you reach them",
      "Time limits on every request: a slow answer now gets \"Gemini took too long to answer\" instead of hanging",
      "\"How the planner thinks\" flowchart on the How it works page: the specialist agents, their tools and the composer, each marked Live or Coming in M4",
    ],
  },
  {
    milestone: "M3",
    title: "Ask about your trip",
    changes: [
      "A chat beside your plan for follow-up questions, answered word by word as Gemini writes (streamed through /api/chat)",
      "Answers know your trip: cities, days, travellers and budget",
      "Suggested questions, a Stop button, and Try again when something goes wrong",
      "Three columns on wide screens: form, plan and chat; the chat sits under the plan on smaller screens",
      "\"Show prices in\": see your budget and the plan's costs in US dollars, euros, pounds and four more currencies, at the European Central Bank's daily reference rate (estimates)",
    ],
  },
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
      "Changelog moved to its own page, linked from the footer",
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
