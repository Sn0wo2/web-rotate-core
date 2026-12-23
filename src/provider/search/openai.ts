import { omit } from "es-toolkit/object"
import { z } from "zod"

import { modelClient, modelGenerate, modelProviderOptions, modelSettingsSchema, webSearchFetch } from "../ai"
import type { SearchProvider } from "./types"
import { modelSearchResponse, searchInstructions } from "./utils"

const settingsSchema = modelSettingsSchema.extend({
  api: z.enum(["search", "answer"]).optional(),
  reasoning: z.object({ effort: z.string().optional(), summary: z.string().optional() }).optional(),
  search_context_size: z.enum(["low", "medium", "high"]).optional(),
  filters: z
    .object({
      allowed_domains: z.array(z.string()).max(100).optional(),
      blocked_domains: z.array(z.string()).max(100).optional(),
    })
    .optional(),
  user_location: z
    .object({
      type: z.literal("approximate").optional(),
      country: z.string().optional(),
      city: z.string().optional(),
      region: z.string().optional(),
      timezone: z.string().optional(),
    })
    .optional(),
  external_web_access: z.boolean().optional(),
  return_token_budget: z.enum(["default", "unlimited"]).optional(),
})

export const openai = {
  id: "openai" as const,
  weight: 74,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { createOpenAI } = await import("@ai-sdk/openai")
    const { filters, user_location, reasoning, return_token_budget } = settings
    const client = createOpenAI({
      ...modelClient("openai", key, settings),
      ...(return_token_budget
        ? {
            fetch: webSearchFetch("invalid OpenAI SDK search request", (tool) => {
              return { ...tool, return_token_budget }
            }),
          }
        : {}),
    })
    const selectedModel = settings.model?.trim() || "gpt-5-mini"
    return modelSearchResponse(
      await modelGenerate(settings, signal, {
        model: client.responses(selectedModel),
        system: searchInstructions(settings, globals.searchResults),
        prompt: queries[0],
        tools: {
          web_search: client.tools.webSearch({
            searchContextSize: settings.search_context_size ?? "medium",
            ...(filters
              ? {
                  filters: {
                    ...(filters.allowed_domains ? { allowedDomains: filters.allowed_domains } : {}),
                    ...(filters.blocked_domains ? { blockedDomains: filters.blocked_domains } : {}),
                  },
                }
              : {}),
            ...(user_location
              ? {
                  userLocation: {
                    type: "approximate",
                    ...(user_location.country ? { country: user_location.country } : {}),
                    ...(user_location.city ? { city: user_location.city } : {}),
                    ...(user_location.region ? { region: user_location.region } : {}),
                    ...(user_location.timezone ? { timezone: user_location.timezone } : {}),
                  },
                }
              : {}),
            ...(settings.external_web_access == null ? {} : { externalWebAccess: settings.external_web_access }),
          }),
        },
        toolChoice: "required",
        providerOptions: {
          openai: {
            maxToolCalls: 1,
            store: false,
            ...(reasoning
              ? {
                  ...(reasoning.effort ? { reasoningEffort: reasoning.effort } : {}),
                  ...(reasoning.summary ? { reasoningSummary: reasoning.summary } : {}),
                }
              : selectedModel === "gpt-5-mini"
                ? { reasoningEffort: "low" }
                : {}),
            ...modelProviderOptions(omit(settings, Object.keys(settingsSchema.shape))),
            ...settings.providerOptions,
            includeWebSearchSources: true,
          },
        },
      }),
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
