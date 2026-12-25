import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const valueserp = {
  id: "valueserp" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.valueserp.com/search"), {
      ...settings,
      q: queries[0],
      api_key: requireKey("valueserp", key),
      output: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "valueserp" })
    if (!isRecord(payload) || !Array.isArray(payload.organic_results))
      throw new Error("Invalid ValueSERP search response")
    return searchResponse({}, payload.organic_results.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
