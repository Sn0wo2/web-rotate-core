import get from "es-toolkit/compat/get"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const oxylabs = {
  id: "oxylabs" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://webapi.oxylabs.io/v1/search", signal, {
      key: requireKey("oxylabs", key),
      body: { ...settings, query: queries[0], max_results: globals.searchResults },
    })
    const rows: unknown = get(payload, "results")
    if (!Array.isArray(rows)) throw new Error("Invalid oxylabs search response")
    return searchResponse(
      {},
      rows
        .slice(0, globals.searchResults)
        .filter(isRecord)
        .map(({ outline, ...item }) => ({ ...item, content: outline })),
    )
  },
} satisfies SearchProvider
