import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const scrapeit = {
  id: "scrapeit" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.scrapeit.io/api/v1/scrape/google/search"), {
      ...settings,
      q: queries[0],
    })
    const payload = await apiJSON(endpoint.href, signal, {
      label: "scrapeit",
      headers: { "x-api-key": requireKey("scrapeit", key) },
    })
    const rows: unknown = get(payload, "data.organic_results")
    if (!Array.isArray(rows)) throw new Error("Invalid scrapeit search response")
    return searchResponse({}, rows.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
