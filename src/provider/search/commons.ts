import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const commons = {
  id: "commons" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://commons.wikimedia.org/w/api.php"), {
      ...settings,
      action: "query",
      list: "search",
      srsearch: queries[0],
      srnamespace: 6,
      srlimit: clamp(globals.searchResults, 1, 500),
      format: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "commons" })
    if (isRecord(payload) && isRecord(payload.error))
      throw new Error(stringValue(payload.error.info) ?? "Wikimedia search failed")
    return searchResponse(
      {},
      firstList(get(payload, "query.search"))
        .filter(isRecord)
        .map((item) => ({
          url: `https://commons.wikimedia.org/?curid=${item.pageid}`,
          title: item.title,
          content: stringValue(item.snippet)?.replace(/<\/?span\b[^>]*>/g, ""),
          updated: item.timestamp,
        })),
    )
  },
} satisfies SearchProvider
