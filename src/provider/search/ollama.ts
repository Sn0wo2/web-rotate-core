import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const ollama = {
  id: "ollama" as const,
  weight: 40,
  run: async ({ key, queries, signal, globals }) => {
    const payload = await apiJSON("https://ollama.com/api/web_search", signal, {
      key: requireKey("ollama", key),
      body: { query: queries[0], max_results: Math.min(globals.searchResults, 10) },
    })
    return searchResponse(payload)
  },
} satisfies SearchProvider
