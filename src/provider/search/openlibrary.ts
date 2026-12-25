import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const openlibrary = {
  id: "openlibrary" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://openlibrary.org/search.json"), {
      ...settings,
      q: queries[0],
      fields: "key,title,author_name,first_publish_year",
      limit: clamp(globals.searchResults, 1, 100),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "openlibrary" })
    return searchResponse(
      {},
      firstList(get(payload, "docs"))
        .filter(isRecord)
        .flatMap(({ key, ...item }) =>
          typeof key === "string" && key.startsWith("/") ? [{ ...item, url: "https://openlibrary.org" + key }] : [],
        ),
    )
  },
} satisfies SearchProvider
