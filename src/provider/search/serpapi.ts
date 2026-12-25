import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const serpapi = {
  id: "serpapi" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://serpapi.com/search.json"), {
      engine: "google",
      ...settings,
      q: queries[0],
      api_key: requireKey("serpapi", key),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "serpapi" })
    if (!isRecord(payload)) throw new Error("Invalid serpapi response")
    if (payload.error) throw new Error(stringValue(payload.error) ?? "serpapi search failed")
    return searchResponse(
      {},
      Array.isArray(payload.organic_results) ? payload.organic_results.slice(0, globals.searchResults) : [],
    )
  },
} satisfies SearchProvider
