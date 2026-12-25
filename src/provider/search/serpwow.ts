import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const serpwow = {
  id: "serpwow" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.serpwow.com/live/search"), {
      engine: "google",
      ...settings,
      q: queries[0],
      api_key: requireKey("serpwow", key),
      output: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "serpwow" })
    const rows: unknown = get(payload, "organic_results")
    if (!Array.isArray(rows)) throw new Error("Invalid serpwow search response")
    return searchResponse({}, rows.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
