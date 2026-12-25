import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const epochal = {
  id: "epochal" as const,
  weight: 85,
  keyless: true,
  optIn: true,
  run: async ({ settings, key, queries, signal, globals }) =>
    searchResponse(
      await apiJSON("https://api.epochal.com/v1/search", signal, {
        headers: { "x-api-key": key ?? "keyless" },
        body: { ...settings, query: queries[0], num_results: clamp(globals.searchResults, 1, key ? 20 : 10) },
      }),
    ),
} satisfies SearchProvider
