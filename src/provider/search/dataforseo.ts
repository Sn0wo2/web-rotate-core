import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const dataforseo = {
  id: "dataforseo" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const credentials = requireKey("dataforseo", key)
    if (!credentials.includes(":")) throw new Error("DataForSEO requires login:password")
    const payload = await apiJSON("https://api.dataforseo.com/v3/serp/google/organic/live/advanced", signal, {
      headers: { Authorization: `Basic ${Buffer.from(credentials).toString("base64")}` },
      body: [
        {
          ...(settings.location_name || settings.location_coordinate ? {} : { location_code: 2840 }),
          ...(settings.language_name ? {} : { language_code: "en" }),
          ...settings,
          keyword: queries[0],
          depth: clamp(globals.searchResults, 1, 200),
        },
      ],
    })
    const task: unknown = get(payload, "tasks[0]")
    if (!isRecord(task) || task.status_code !== 20_000)
      throw new Error(
        stringValue(get(task, "status_message")) ??
          stringValue(get(payload, "status_message")) ??
          "DataForSEO search failed",
      )
    const items = firstList(get(task, "result[0]")).filter((item) => isRecord(item) && item.type === "organic")
    return searchResponse({}, items.slice(0, globals.searchResults))
  },
} satisfies SearchProvider
