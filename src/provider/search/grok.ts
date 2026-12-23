import { omit } from "es-toolkit/object"
import { z } from "zod"

import { modelClient, modelGenerate, modelProviderOptions, modelSettingsSchema, webSearchFetch } from "../ai"
import type { SearchProvider } from "./types"
import { modelSearchResponse, searchInstructions } from "./utils"

const settingsSchema = modelSettingsSchema.extend({
  api: z.enum(["search", "answer"]).optional(),
  max_turns: z.number().int().positive().optional(),
  filters: z
    .object({
      allowed_domains: z.array(z.string()).max(5).optional(),
      excluded_domains: z.array(z.string()).max(5).optional(),
    })
    .refine((filters) => !(filters.allowed_domains && filters.excluded_domains), {
      message: "allowed_domains and excluded_domains cannot be used together",
    })
    .optional(),
  enable_image_understanding: z.boolean().optional(),
  enable_image_search: z.boolean().optional(),
})

export const grok = {
  id: "grok" as const,
  weight: 54,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { createXai } = await import("@ai-sdk/xai")
    const client = createXai({
      ...modelClient("grok", key, settings),
      ...(settings.filters
        ? {
            fetch: webSearchFetch("Invalid xAI tool request", (tool) => {
              return { ...omit(tool, ["allowed_domains", "excluded_domains"]), filters: settings.filters }
            }),
          }
        : {}),
    })
    return modelSearchResponse(
      await modelGenerate(settings, signal, {
        model: client.responses(settings.model?.trim() || "grok-4.7"),
        system: searchInstructions(settings, globals.searchResults),
        prompt: queries[0],
        tools: {
          web_search: client.tools.webSearch({
            ...(settings.filters?.allowed_domains ? { allowedDomains: settings.filters.allowed_domains } : {}),
            ...(settings.filters?.excluded_domains ? { excludedDomains: settings.filters.excluded_domains } : {}),
            ...(settings.enable_image_understanding == null
              ? {}
              : { enableImageUnderstanding: settings.enable_image_understanding }),
            ...(settings.enable_image_search == null ? {} : { enableImageSearch: settings.enable_image_search }),
          }),
        },
        toolChoice: "required",
        providerOptions: {
          xai: {
            ...modelProviderOptions(omit(settings, Object.keys(settingsSchema.shape))),
            ...settings.providerOptions,
            maxTurns: settings.max_turns ?? settings.providerOptions?.maxTurns ?? 3,
            store: false,
            include: ["web_search_call.action.sources"],
          },
        },
      }),
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
