import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const archive = {
  id: "archive" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://archive.org/advancedsearch.php"), {
      ...settings,
      q: queries[0],
      "fl[]": ["identifier", "title", "creator", "date", "mediatype"],
      rows: clamp(globals.searchResults, 1, 100),
      output: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "archive" })
    return searchResponse(
      {},
      firstList(get(payload, "response.docs"))
        .filter(isRecord)
        .flatMap(({ identifier, ...item }) =>
          typeof identifier === "string"
            ? [{ ...item, url: `https://archive.org/details/${encodeURIComponent(identifier)}` }]
            : [],
        ),
    )
  },
} satisfies SearchProvider
