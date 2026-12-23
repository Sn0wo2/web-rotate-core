import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiBase, apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

const settingsSchema = z.looseObject({
  baseUrl: z.url().optional(),
  query: z.string().optional(),
  sources: z.array(z.string()).optional(),
  categories: z.array(z.string()).optional(),
  includeDomains: z.array(z.string()).optional(),
  excludeDomains: z.array(z.string()).optional(),
  tbs: z.string().optional(),
  location: z.string().optional(),
  country: z.string().optional(),
  timeout: z.number().int().positive().optional(),
  highlights: z.boolean().optional(),
  scrapeOptions: z.record(z.string(), z.json()).optional(),
})

export const nous = {
  id: "nous" as const,
  weight: 73,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const {
      baseUrl = "https://firecrawl-gateway.nousresearch.com",
      query: configuredQuery,
      sources,
      categories,
      includeDomains,
      excludeDomains,
      tbs,
      location,
      country,
      timeout,
      highlights,
      scrapeOptions,
    } = settings
    const query = configuredQuery === undefined ? queries[0] : configuredQuery
    if (!query.trim()) throw new Error("Query cannot be empty")
    const payload = await apiJSON(apiBase(baseUrl, "/v2/search"), signal, {
      key: requireKey("nous", key),
      body: {
        query,
        ...(sources ? { sources } : {}),
        ...(categories ? { categories } : {}),
        ...(includeDomains ? { includeDomains } : {}),
        ...(excludeDomains ? { excludeDomains } : {}),
        limit: clamp(globals.searchResults, 1, 100),
        ...(tbs != null ? { tbs } : {}),
        ...(location != null ? { location } : {}),
        ...(country != null ? { country } : {}),
        ...(timeout != null ? { timeout } : {}),
        ...(highlights != null ? { highlights } : {}),
        ...(scrapeOptions ? { scrapeOptions } : {}),
      },
    })
    const response = isRecord(payload) ? payload : {}
    if (!response.success) {
      const error = response.error ?? response.message
      throw new Error(
        (typeof error === "string" ? error : isRecord(error) ? stringValue(error.message) : undefined) ??
          "Nous Portal search failed",
      )
    }
    const data = response.data
    return searchResponse(
      {
        ...(Array.isArray(response.agent_hints) && response.agent_hints.every((hint) => typeof hint === "string")
          ? { agent_hints: [...response.agent_hints] as string[] }
          : {}),
        ...(response.warning ? { warning: response.warning } : {}),
      },
      Array.isArray(data)
        ? data
        : isRecord(data)
          ? Object.values(data).flatMap((value) => (Array.isArray(value) ? value : []))
          : [],
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
