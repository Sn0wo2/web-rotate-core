import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const stackexchange = {
  id: "stackexchange" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.stackexchange.com/2.3/search/advanced"), {
      site: "stackoverflow",
      sort: "relevance",
      ...settings,
      key,
      q: queries[0],
      pagesize: clamp(globals.searchResults, 1, 100),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "stackexchange" })
    return searchResponse(
      payload,
      firstList(payload)
        .filter(isRecord)
        .map(({ creation_date, last_activity_date, ...item }) => ({
          ...item,
          published: creation_date,
          updated: last_activity_date,
        })),
    )
  },
} satisfies SearchProvider
