import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const crossref = {
  id: "crossref" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.crossref.org/works"), {
      select: "DOI,title,URL,published,publisher,container-title",
      ...settings,
      query: queries[0],
      rows: clamp(globals.searchResults, 1, 1000),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "crossref" })
    const items = firstList(get(payload, "message"))
      .filter(isRecord)
      .map((item) => {
        const date: unknown = get(item, "published.date-parts[0]")
        return {
          url: stringValue(item.URL) ?? (item.DOI ? `https://doi.org/${item.DOI}` : undefined),
          title: get(item, "title[0]"),
          published: Array.isArray(date) && date.length === 3 ? Date.UTC(date[0], date[1] - 1, date[2]) : undefined,
          publisher: item.publisher,
          journal: get(item, "container-title[0]"),
          doi: item.DOI,
        }
      })
    return searchResponse({}, items)
  },
} satisfies SearchProvider
