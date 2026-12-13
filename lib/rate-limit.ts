import { createHash } from "node:crypto";

/**
 * Rate limits for the routes that call Gemini: fixed windows per visitor.
 * Server-only: import this from app/api/** only.
 *
 * Honest limit: the counts live in this server instance's memory. Vercel can
 * run several instances, so a determined visitor could get more than the
 * limit. A shared limit needs a key-value store (a new package and service);
 * see "Not now" in docs/specs/m4-critic-and-guardrails.md.
 */

const TEN_MINUTES = 10 * 60_000;

/** "about 4 minutes", "about 1 minute". */
function aboutMinutes(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

export const RATE_LIMITS = {
  plan: {
    limit: 5,
    windowMs: TEN_MINUTES,
    message: (wait: string) => `You've planned 5 trips in the last 10 minutes. Please try again in ${wait}.`,
  },
  chat: {
    limit: 20,
    windowMs: TEN_MINUTES,
    message: (wait: string) => `You've asked 20 questions in the last 10 minutes. Please try again in ${wait}.`,
  },
  cityFact: {
    limit: 10,
    windowMs: TEN_MINUTES,
    message: (wait: string) => `You've asked for 10 city facts in the last 10 minutes. Please try again in ${wait}.`,
  },
  health: {
    limit: 5,
    windowMs: 60_000,
    message: (wait: string) => `Too many health checks. Please try again in ${wait}.`,
  },
} as const;

export type RateLimitName = keyof typeof RATE_LIMITS;

type Window = { count: number; resetAt: number };

/** Counts per route and visitor. Old entries are dropped as the map grows. */
const windows = new Map<string, Window>();
const MAX_ENTRIES = 10_000;

/**
 * A stable, anonymous key for the visitor: a hash of the IP address Vercel
 * reports, so the address itself is never kept, not even in memory. Never log it.
 */
export function visitorKey(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

function tidy(now: number) {
  if (windows.size < MAX_ENTRIES) return;
  for (const [key, w] of windows) if (w.resetAt <= now) windows.delete(key);
  // Still full (a flood of new visitors): drop the oldest entries.
  for (const key of windows.keys()) {
    if (windows.size < MAX_ENTRIES) break;
    windows.delete(key);
  }
}

/**
 * Counts one request from this visitor on this route. Returns ok, or how long
 * to wait and a friendly message. A refused request isn't counted.
 */
export function checkRateLimit(name: RateLimitName, visitor: string, now = Date.now()) {
  const { limit, windowMs, message } = RATE_LIMITS[name];
  const key = `${name}:${visitor}`;
  tidy(now);

  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const };
  }
  if (current.count < limit) {
    current.count += 1;
    return { ok: true as const };
  }
  const retryAfterSeconds = Math.ceil((current.resetAt - now) / 1000);
  return { ok: false as const, retryAfterSeconds, message: message(aboutMinutes(retryAfterSeconds)) };
}

/**
 * For a route: null when the request may go ahead, or a ready-made 429
 * response with a Retry-After header. `extra` adds fields the route's
 * replies always have (the health check's `ok: false`).
 */
export function rateLimited(request: Request, name: RateLimitName, extra: Record<string, unknown> = {}) {
  const result = checkRateLimit(name, visitorKey(request));
  if (result.ok) return null;
  return Response.json(
    { ...extra, error: result.message },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}
