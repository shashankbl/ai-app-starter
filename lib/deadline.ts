/**
 * A time budget for one request, so a route always answers before the
 * platform's maxDuration cuts it off. Server-only.
 */

/** Starts the clock: `totalMs` is how long the whole request may take. */
export function startDeadline(totalMs: number) {
  const endsAt = Date.now() + totalMs;
  return {
    /** Milliseconds left (never negative). */
    left: () => Math.max(0, endsAt - Date.now()),
    /** An abort signal that fires when the time is up, keeping `reserveMs` back for later steps. */
    signal: (reserveMs = 0) => AbortSignal.timeout(Math.max(1, endsAt - reserveMs - Date.now())),
  };
}

/**
 * Waits for `work`, but no longer than `ms`: after that, returns `fallback()`
 * instead. For optional steps (like forecasts) that must never hold up the
 * answer. The work itself keeps its own timeouts.
 */
export async function withinTime<T>(work: Promise<T>, ms: number, fallback: () => T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback()), Math.max(0, ms));
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}
