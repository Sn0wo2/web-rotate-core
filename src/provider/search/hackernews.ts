import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const hackernews = {
  id: "hackernews" as const,
  weight: 40,
  keyless: true,
  optIn: true,
  run: async ({ settings, queries, signal, globals }) => {
    const { sort, ...options } = settings
    const endpoint = urlParams(
      new URL(
        sort === "date" ? "https://hn.algolia.com/api/v1/search_by_date" : "https://hn.algolia.com/api/v1/search",
      ),
      {
        ...options,
        tags: "story",
        query: queries[0],
        hitsPerPage: clamp(globals.searchResults, 1, 100),
      },
    )
    const payload = await apiJSON(endpoint.href, signal, { label: "hackernews" })
    return searchResponse(
      payload,
      firstList(payload)
        .filter(isRecord)
        .map((item) => ({
          url: stringValue(item.url) ?? `https://news.ycombinator.com/item?id=${item.objectID}`,
          title: item.title,
          published: item.created_at,
          author: item.author,
          points: item.points,
          comments: item.num_comments,
        })),
    )
  },
} satisfies SearchProvider
