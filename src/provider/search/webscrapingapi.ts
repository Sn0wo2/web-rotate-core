import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const webscrapingapi = {
  id: "webscrapingapi" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://serpapi.webscrapingapi.com/v2"), {
      ...settings,
      api_key: requireKey("webscrapingapi", key),
      engine: "google",
      q: queries[0],
      num: globals.searchResults,
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "webscrapingapi" })
    if (!isRecord(payload) || !Array.isArray(payload.organic)) throw new Error("Invalid WebScrapingAPI search response")
    return searchResponse({}, payload.organic.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
