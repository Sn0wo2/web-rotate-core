import get from "es-toolkit/compat/get"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const decodo = {
  id: "decodo" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://data.decodo.com/v1/scrape", signal, {
      key: requireKey("decodo", key),
      body: { ...settings, query: queries[0], target: "google_search", parse: true },
    })
    const rows: unknown = get(payload, "results[0].content.results.results.organic")
    if (!Array.isArray(rows)) throw new Error("Invalid decodo search response")
    return searchResponse(
      {},
      rows
        .slice(0, globals.searchResults)
        .filter(isRecord)
        .map(({ desc, ...item }) => ({ ...item, content: desc })),
    )
  },
} satisfies SearchProvider
