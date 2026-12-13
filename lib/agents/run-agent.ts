import { google } from "@ai-sdk/google";
import { generateText, isStepCount, Output, type ToolSet } from "ai";
import type { z } from "zod";
import { GEMINI_MODEL } from "@/lib/model";

/**
 * runAgent: how every planning agent calls Gemini. Server-only: import this
 * from lib/agents only.
 */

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
 * answer is one more step, so `maxSteps` must allow for both.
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
  maxSteps = 1,
  maxOutputTokens,
  timeoutMs = 30_000,
  signal,
}: {
  name: string;
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  tools?: ToolSet;
  maxSteps?: number;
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
      tools,
      stopWhen: isStepCount(maxSteps),
      output: Output.object({ name, schema }),
      maxOutputTokens,
      abortSignal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    return result.output as T;
  } catch (error) {
    throw new AgentError(name, { cause: error });
  }
}
