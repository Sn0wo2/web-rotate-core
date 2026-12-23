import type { generateText, ToolSet } from "ai"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { camelCase } from "es-toolkit/string"
import { z } from "zod"

import { sdkRequest, USER_AGENT } from "../shared/http"
import { requireKey } from "./utils"

export type ModelResult = Pick<
  Awaited<ReturnType<typeof generateText>>,
  "usage" | "finishReason" | "rawFinishReason" | "warnings" | "sources" | "toolResults"
> & {
  finalStep: Pick<Awaited<ReturnType<typeof generateText>>["finalStep"], "content" | "response" | "providerMetadata">
}

export const modelSettingsSchema = z.looseObject({
  model: z.string().optional(),
  baseUrl: z.url().optional(),
  instructions: z.string().optional(),
  max_output_tokens: z.number().int().positive().optional(),
  max_steps: z.number().int().min(1).max(10).optional(),
  temperature: z.number().optional(),
  top_p: z.number().optional(),
  providerOptions: z.record(z.string(), z.json()).optional(),
})

export function modelClient(provider: string, key: string | undefined, settings: { baseUrl?: string | undefined }) {
  return { apiKey: requireKey(provider, key), ...(settings.baseUrl ? { baseURL: settings.baseUrl } : {}) }
}

export function webSearchFetch(error: string, patch: (tool: Record<string, unknown>) => Record<string, unknown>) {
  return Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof init?.body !== "string") throw new Error(error)
      const body: unknown = JSON.parse(init.body)
      if (!(isRecord(body) && Array.isArray(body.tools))) throw new Error(error)
      body.tools = body.tools.map((tool) => (isRecord(tool) && tool.type === "web_search" ? patch(tool) : tool))
      return fetch(input, { ...init, body: JSON.stringify(body) })
    },
    { preconnect: fetch.preconnect },
  )
}

export async function modelGenerate<TOOLS extends ToolSet>(
  settings: z.output<typeof modelSettingsSchema>,
  signal: AbortSignal,
  options: {
    model: Parameters<typeof generateText>[0]["model"]
    system: string
    prompt: string
    tools: TOOLS
    toolChoice?: "required"
    providerOptions?: NonNullable<Parameters<typeof generateText>[0]["providerOptions"]>
  },
) {
  const { generateText, isStepCount } = await import("ai")
  return sdkRequest(signal, (abortSignal) =>
    generateText<TOOLS>({
      maxOutputTokens: settings.max_output_tokens ?? 2048,
      maxRetries: 0,
      stopWhen: isStepCount(settings.max_steps ?? 3),
      include: { responseBody: true },
      headers: { "User-Agent": USER_AGENT },
      ...(settings.temperature == null ? {} : { temperature: settings.temperature }),
      ...(settings.top_p == null ? {} : { topP: settings.top_p }),
      ...options,
      abortSignal,
    }),
  )
}

export function modelProviderOptions(settings: Record<string, unknown>) {
  return z.record(z.string(), z.json()).parse(
    Object.fromEntries(
      Object.entries(settings)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [camelCase(key), value]),
    ),
  )
}

export function modelMetadata(result: Pick<ModelResult, "usage" | "finishReason" | "finalStep" | "warnings">) {
  return {
    usage: result.usage,
    finishReason: result.finishReason,
    model: result.finalStep.response.modelId,
    ...(result.finalStep.providerMetadata ? { providerMetadata: result.finalStep.providerMetadata } : {}),
    ...(result.warnings?.length ? { warnings: result.warnings } : {}),
  }
}
