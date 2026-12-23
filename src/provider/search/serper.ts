import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const serper = {
  id: "serper" as const,
  weight: 62,
  run: async ({ settings, key, queries, signal, globals }) =>
    searchResponse(
      await apiJSON("https://google.serper.dev/search", signal, {
        body: { ...settings, q: queries[0], num: clamp(globals.searchResults, 1, 100) },
        headers: { "X-API-Key": requireKey("serper", key) },
      }),
    ),
} satisfies SearchProvider
