import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const radius = {
  id: "radius" as const,
  weight: 70,
  run: async ({ settings, key, queries, signal, globals }) =>
    searchResponse(
      await apiJSON("https://radius.pi.dev/v1/search", signal, {
        key: requireKey("radius", key),
        body: { max_results: Math.max(1, globals.searchResults), ...settings, query: queries[0] },
      }),
    ),
} satisfies SearchProvider
