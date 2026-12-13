import { google } from "@ai-sdk/google";
import { generateText, isStepCount, Output, type Tool, type ToolSet } from "ai";
import type { z } from "zod";
import { GEMINI_MODEL } from "@/lib/model";

/**
 * runAgent: how every planning agent calls Gemini. Server-only: import this
 * from lib/agents only.
 */

/**
 * Each agent's step limit: a step is one model call (a round of tool calls,
 * or the final answer). Kept in one place so the limits are easy to review.
 */
export const AGENT_STEP_LIMITS = {
  season: 4, // getWeather, a possible retry, the answer, one spare
  logistics: 5, // a round of getTravelTime, a possible second round, the answer, spares
  budget: 1,
  culture: 1,
  composer: 1,
  critic: 1,
} as const;

/** How each agent is named in messages to the traveller. */
export const AGENT_LABELS: Record<keyof typeof AGENT_STEP_LIMITS, string> = {
  season: "season planner",
  logistics: "route planner",
  budget: "budget planner",
  culture: "culture planner",
  composer: "plan writer",
  critic: "reviewer",
};

/** No agent may make more tool calls than this in one plan, however it asks. */
export const MAX_TOOL_CALLS_PER_AGENT = 8;

/** What a tool says once the agent has used up its tool calls. */
export const TOOL_LIMIT_REACHED = {
  limitReached: true,
  message: "Tool-call limit reached for this plan. Finish with what you have, and say anything you couldn't check is approximate.",
};

/**
 * Wraps every tool so that, together, they run at most `max` times. Counted
 * here rather than with steps, because one step can ask for many tool calls
 * at once. Calls past the limit don't reach the outside service.
 */
export function capToolCalls(tools: ToolSet, max = MAX_TOOL_CALLS_PER_AGENT): ToolSet {
  let used = 0;
  return Object.fromEntries(
    Object.entries(tools).map(([name, t]) => {
      const execute = t.execute;
      if (!execute) return [name, t];
      const capped: Tool = {
        ...t,
        execute: async (input, options) => {
          if (used >= max) return TOOL_LIMIT_REACHED;
          used += 1;
          return execute(input, options);
        },
      };
      return [name, capped];
    }),
  );
}

/** Thrown when an agent fails, naming the agent so the app can say which one. */
export class AgentError extends Error {
  constructor(
    readonly agent: string,
    options?: { cause?: unknown },
  ) {
    super(`The ${agent} agent didn't answer.`, options);
    this.name = "AgentError";
  }

  /** The HTTP status Gemini replied with, if any (e.g. 429 for a rate limit). */
  get statusCode(): number | undefined {
    const cause = this.cause as { statusCode?: number; lastError?: { statusCode?: number } } | undefined;
    return cause?.statusCode ?? cause?.lastError?.statusCode;
  }
}

/**
 * Asks Gemini for one structured answer that must match `schema`, optionally
 * letting it call `tools` first. Each tool round is one step, and the final
 * answer is one more step; the agent's limit comes from AGENT_STEP_LIMITS,
 * and its tools can run at most MAX_TOOL_CALLS_PER_AGENT times in total.
 *
 * Never logs: any failure (timeout, wrong shape, Gemini error, abort)
 * becomes an AgentError carrying the agent's name.
 */
export async function runAgent<T>({
  name,
  schema,
  system,
  prompt,
  tools,
  maxOutputTokens,
  timeoutMs = 30_000,
  signal,
}: {
  name: keyof typeof AGENT_STEP_LIMITS;
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  tools?: ToolSet;
  maxOutputTokens: number;
  timeoutMs?: number;
  /** Shared by agents running together, so one failure can stop the rest. */
  signal?: AbortSignal;
}): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  try {
    const result = await generateText({
      model: google(GEMINI_MODEL),
      system,
      prompt,
      tools: tools && capToolCalls(tools),
      stopWhen: isStepCount(AGENT_STEP_LIMITS[name]),
      output: Output.object({ name, schema }),
      maxOutputTokens,
      abortSignal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    return result.output as T;
  } catch (error) {
    throw new AgentError(name, { cause: error });
  }
}
