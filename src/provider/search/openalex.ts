import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const openalex = {
  id: "openalex" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.openalex.org/works"), {
      ...settings,
      select: "id,doi,title,publication_date,cited_by_count",
      search: queries[0],
      "per-page": clamp(globals.searchResults, 1, 100),
      api_key: key,
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "openalex" })
    return searchResponse(
      {},
      firstList(payload)
        .filter(isRecord)
        .map((item) => ({
          url: item.id,
          title: item.title,
          doi: item.doi,
          published: item.publication_date,
          cited_by_count: item.cited_by_count,
        })),
    )
  },
} satisfies SearchProvider
