import { apiJSON } from "../../shared/http"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const contextdev = {
  id: "contextdev" as const,
  weight: 40,
  keyless: true,
  keylessEnabled: ({ index, markdownOptions, highlightsOptions }) =>
    (index == null || index === "web") && markdownOptions == null && highlightsOptions == null,
  run: async ({ settings, key, queries: [query], signal, globals }) => {
    const payload = await apiJSON("https://api.context.dev/v1/web/search", signal, {
      key,
      body: {
        ...settings,
        query: query.length > 500 ? Array.from(query).slice(0, 500).join("") : query,
        numResults: Math.min(globals.searchResults, key ? 100 : 10),
      },
    })
    return searchResponse(payload)
  },
} satisfies SearchProvider
