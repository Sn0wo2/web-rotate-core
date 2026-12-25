import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const serply = {
  id: "serply" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.serply.io/v1/search/"), {
      ...settings,
      q: queries[0],
    })
    const payload = await apiJSON(endpoint.href, signal, {
      label: "serply",
      headers: { "X-Api-Key": requireKey("serply", key) },
    })
    const rows: unknown = get(payload, "results")
    if (!Array.isArray(rows)) throw new Error("Invalid serply search response")
    return searchResponse({}, rows.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
