import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const bocha = {
  id: "bocha" as const,
  weight: 55,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://api.bochaai.com/v1/web-search", signal, {
      key,
      body: { summary: true, ...settings, query: queries[0], count: clamp(globals.searchResults, 1, 50) },
    })
    return searchResponse(payload, get(payload, "data.webPages.value"))
  },
} satisfies SearchProvider
