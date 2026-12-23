import { mapValues } from "es-toolkit/object"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const tinyfish = {
  id: "tinyfish" as const,
  weight: 72,
  run: async ({ settings, key, queries, signal }) => {
    const endpoint = urlParams(
      new URL("https://api.search.tinyfish.ai"),
      mapValues({ domain_type: "web", ...settings, query: queries[0] }, (value) =>
        Array.isArray(value) ? value.join(",") : value,
      ),
    )
    return searchResponse(
      await apiJSON(endpoint.toString(), signal, {
        headers: { "X-API-Key": requireKey("tinyfish", key) },
      }),
    )
  },
} satisfies SearchProvider
