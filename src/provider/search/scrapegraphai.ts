import { clamp } from "es-toolkit/math"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const scrapegraphai = {
  id: "scrapegraphai" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) =>
    searchResponse(
      await apiJSON("https://v2-api.scrapegraphai.com/api/search", signal, {
        headers: { "SGAI-APIKEY": requireKey("scrapegraphai", key) },
        body: { ...settings, query: queries[0], numResults: clamp(globals.searchResults, 1, 20) },
      }),
    ),
} satisfies SearchProvider
