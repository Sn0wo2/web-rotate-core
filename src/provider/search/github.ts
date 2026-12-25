import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const github = {
  id: "github" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.github.com/search/repositories"), {
      ...settings,
      q: queries[0],
      per_page: clamp(globals.searchResults, 1, 100),
    })
    const payload = await apiJSON(endpoint.href, signal, {
      key,
      label: "github",
      headers: { Accept: "application/vnd.github+json" },
    })
    return searchResponse(
      {},
      firstList(payload)
        .filter(isRecord)
        .map((item) => ({
          url: item.html_url,
          title: item.full_name,
          description: item.description,
          updated: item.updated_at,
          language: item.language,
          stars: item.stargazers_count,
        })),
    )
  },
} satisfies SearchProvider
