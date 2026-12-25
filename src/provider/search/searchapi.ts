import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const searchapi = {
  id: "searchapi" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://www.searchapi.io/api/v1/search"), {
      engine: "google",
      ...settings,
      q: queries[0],
    })
    const payload = await apiJSON(endpoint.href, signal, {
      label: "searchapi",
      headers: { Authorization: requireKey("searchapi", key) },
    })
    if (!isRecord(payload)) throw new Error("Invalid searchapi response")
    if (payload.error) throw new Error(stringValue(payload.error) ?? "searchapi search failed")
    return searchResponse(
      {},
      Array.isArray(payload.organic_results) ? payload.organic_results.slice(0, globals.searchResults) : [],
    )
  },
} satisfies SearchProvider
