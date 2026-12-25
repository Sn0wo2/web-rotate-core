import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const kagi = {
  id: "kagi" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://kagi.com/api/v1/search", signal, {
      key: requireKey("kagi", key),
      body: { ...settings, query: queries[0], limit: clamp(globals.searchResults, 1, 1024) },
    })
    return searchResponse(payload, get(payload, "data.search"))
  },
} satisfies SearchProvider
