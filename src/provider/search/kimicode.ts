import { clamp } from "es-toolkit/math"
import { isPlainObject } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { kimiCodeHeaders } from "../kimicode"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const kimicode = {
  id: "kimicode" as const,
  weight: 50,
  optIn: true,
  run: async ({ key, queries, signal, globals }) => {
    const payload = await apiJSON("https://api.kimi.com/coding/v1/search", signal, {
      label: "Kimi Code search",
      key: requireKey("kimicode", key),
      headers: { ...kimiCodeHeaders, "X-Msh-Tool-Call-Id": crypto.randomUUID() },
      body: {
        text_query: queries[0],
        limit: clamp(globals.searchResults, 1, 20),
        enable_page_crawling: false,
        timeout_seconds: 30,
      },
    })
    if (!isPlainObject(payload) || !Array.isArray(payload.search_results))
      throw new Error("Invalid Kimi Code search response")
    return searchResponse(payload.search_results)
  },
} satisfies SearchProvider
