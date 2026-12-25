import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const wikidata = {
  id: "wikidata" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://www.wikidata.org/w/api.php"), {
      language: "en",
      ...settings,
      action: "wbsearchentities",
      search: queries[0],
      format: "json",
      limit: clamp(globals.searchResults, 1, 50),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "wikidata" })
    if (isRecord(payload) && isRecord(payload.error))
      throw new Error(stringValue(payload.error.info) ?? "Wikimedia search failed")
    return searchResponse(
      {},
      firstList(get(payload, "search"))
        .filter(isRecord)
        .map((item) => ({
          url: item.concepturi,
          title: item.label ?? item.id,
          description: item.description,
        })),
    )
  },
} satisfies SearchProvider
