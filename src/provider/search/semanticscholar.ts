import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const semanticscholar = {
  id: "semanticscholar" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.semanticscholar.org/graph/v1/paper/search"), {
      fields: "title,year,url,publicationDate,abstract",
      ...settings,
      query: queries[0],
      limit: clamp(globals.searchResults, 1, 100),
    })
    const payload = await apiJSON(endpoint.href, signal, {
      label: "semanticscholar",
      headers: key ? { "x-api-key": key } : {},
    })
    return searchResponse(
      {},
      firstList(payload)
        .filter(isRecord)
        .map(({ abstract, publicationDate, ...item }) => ({
          ...item,
          content: abstract,
          published: publicationDate,
        })),
    )
  },
} satisfies SearchProvider
