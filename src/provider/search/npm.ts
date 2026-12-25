import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const npm = {
  id: "npm" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://registry.npmjs.org/-/v1/search"), {
      ...settings,
      text: queries[0],
      size: clamp(globals.searchResults, 1, 250),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "npm" })
    return searchResponse(
      {},
      firstList(payload).flatMap((item) => {
        if (!isRecord(item) || !isRecord(item.package)) return []
        const { name, description, version, links, date } = item.package
        return [{ url: isRecord(links) ? links.npm : undefined, title: name, description, version, updated: date }]
      }),
    )
  },
} satisfies SearchProvider
