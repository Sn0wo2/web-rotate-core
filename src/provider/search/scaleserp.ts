import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const scaleserp = {
  id: "scaleserp" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.scaleserp.com/search"), {
      ...settings,
      q: queries[0],
      api_key: requireKey("scaleserp", key),
      output: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "scaleserp" })
    const rows: unknown = get(payload, "organic_results")
    if (!Array.isArray(rows)) throw new Error("Invalid scaleserp search response")
    return searchResponse({}, rows.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
