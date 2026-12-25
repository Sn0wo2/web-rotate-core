import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const maven = {
  id: "maven" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://search.maven.org/solrsearch/select"), {
      ...settings,
      q: queries[0],
      rows: clamp(globals.searchResults, 1, 200),
      wt: "json",
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "maven" })
    return searchResponse(
      {},
      firstList(get(payload, "response.docs"))
        .filter(isRecord)
        .flatMap((item) => {
          if (typeof item.g !== "string" || typeof item.a !== "string") return []
          return [
            {
              url: `https://central.sonatype.com/artifact/${encodeURIComponent(item.g)}/${encodeURIComponent(item.a)}`,
              title: item.id,
              version: item.latestVersion ?? item.v,
              updated: item.timestamp,
            },
          ]
        }),
    )
  },
} satisfies SearchProvider
