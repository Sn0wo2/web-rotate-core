import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const nimble = {
  id: "nimble" as const,
  weight: 74,
  run: async ({ settings, key, queries, signal, globals }) =>
    searchResponse(
      await apiJSON("https://sdk.nimbleway.com/v2/search", signal, {
        key,
        body: {
          search_depth: "standard",
          focus: "general",
          output_format: "plain_text",
          full_content: false,
          ...settings,
          query: queries[0],
          max_results: clamp(globals.searchResults, 1, 100),
        },
      }),
    ),
} satisfies SearchProvider
