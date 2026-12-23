import { z } from "zod"

import { modelClient, modelGenerate, modelProviderOptions, modelSettingsSchema } from "../ai"
import type { SearchProvider } from "./types"
import { modelSearchResponse, searchInstructions } from "./utils"

const settingsSchema = modelSettingsSchema.extend({
  api: z.enum(["search", "answer"]).optional(),
  google_search: z
    .looseObject({
      searchTypes: z
        .object({
          webSearch: z.object({}).optional(),
          imageSearch: z.object({}).optional(),
        })
        .optional(),
      timeRangeFilter: z
        .object({
          startTime: z.string(),
          endTime: z.string(),
        })
        .optional(),
    })
    .optional(),
  url_context: z.boolean().optional(),
})

export const gemini = {
  id: "gemini" as const,
  weight: 54,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google")
    const google = createGoogleGenerativeAI(modelClient("gemini", key, settings))
    return modelSearchResponse(
      await modelGenerate(settings, signal, {
        model: google(settings.model?.trim() || "gemini-2.5-flash"),
        system: searchInstructions(settings, globals.searchResults),
        prompt: queries[0],
        tools: {
          google_search: google.tools.googleSearch(settings.google_search ?? {}),
          ...(settings.url_context ? { url_context: google.tools.urlContext({}) } : {}),
        },
        ...(settings.providerOptions
          ? { providerOptions: { google: modelProviderOptions(settings.providerOptions) } }
          : {}),
      }),
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
