import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const scrapingdog = {
  id: "scrapingdog" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { include_domains, exclude_domains, ...options } = settings
    const endpoint = urlParams(new URL("https://api.scrapingdog.com/web_search"), {
      ...options,
      api_key: requireKey("scrapingdog", key),
      query: queries[0],
      limit: clamp(globals.searchResults, 1, 100),
      include_domains: Array.isArray(include_domains) ? include_domains.join(",") : include_domains,
      exclude_domains: Array.isArray(exclude_domains) ? exclude_domains.join(",") : exclude_domains,
    })
    return searchResponse(await apiJSON(endpoint.href, signal, { label: "scrapingdog" }))
  },
} satisfies SearchProvider
