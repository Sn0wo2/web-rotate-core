import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const iqs = {
  id: "iqs" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { engineType = "CNAuto", advancedParams, ...options } = settings
    const maxResults =
      engineType === "GenericAdvanced" || engineType === "CNLiteBasic" || engineType === "GlobalBasic" ? 50 : 10
    const payload = await apiJSON("https://cloud-iqs.aliyuncs.com/search/unified", signal, {
      key: requireKey("iqs", key),
      body: {
        ...options,
        query: queries[0],
        engineType,
        advancedParams: {
          ...(isRecord(advancedParams) ? advancedParams : {}),
          numResults: String(clamp(globals.searchResults, 1, maxResults)),
        },
      },
    })
    if (!isRecord(payload) || !Array.isArray(payload.pageItems)) throw new Error("Invalid IQS search response")
    return searchResponse(
      payload,
      payload.pageItems.filter(isRecord).map(({ markdownText, mainText, publishedTime, ...item }) => ({
        ...item,
        content: stringValue(markdownText) ?? stringValue(mainText),
        published: publishedTime,
      })),
    )
  },
} satisfies SearchProvider
