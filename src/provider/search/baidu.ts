import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const baidu = {
  id: "baidu" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://qianfan.baidubce.com/v2/ai_search/web_search", signal, {
      key: requireKey("baidu", key),
      body: {
        search_source: "baidu_search_v2",
        resource_type_filter: [{ type: "web", top_k: clamp(globals.searchResults, 1, 50) }],
        ...settings,
        messages: [{ role: "user", content: queries[0] }],
      },
    })
    if (!isRecord(payload) || !Array.isArray(payload.references))
      throw new Error((isRecord(payload) && stringValue(payload.error_msg)) || "Invalid Baidu search response")
    return searchResponse(payload, payload.references)
  },
} satisfies SearchProvider
