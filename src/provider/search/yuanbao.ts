import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

const settingsSchema = z.looseObject({ edition: z.enum(["general", "flagship"]).optional() })

export const yuanbao = {
  id: "yuanbao" as const,
  weight: 80,
  weightFor: (settings) =>
    settings.edition === "flagship" && (settings.Switch ?? "open_summary") === "open_summary" ? 82 : undefined,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { edition, ...options } = settings
    const payload = await apiJSON("https://api.wsa.cloud.tencent.com/SearchPro", signal, {
      key: requireKey("yuanbao", key),
      body: {
        Mode: 0,
        ...(edition === "flagship" ? { Switch: "open_summary" } : {}),
        ...options,
        Query: queries[0],
        Cnt: clamp(Math.ceil(globals.searchResults / 10), 1, 5) * 10,
      },
    })
    const response = isRecord(payload) && isRecord(payload.Response) ? payload.Response : {}
    if (isRecord(response.Error)) throw new Error(stringValue(response.Error.Message) ?? "Yuanbao search failed")
    if (!Array.isArray(response.Pages)) throw new Error("Invalid Yuanbao response")
    const items = response.Pages.flatMap((page) => {
      const item: unknown = typeof page === "string" ? JSON.parse(page) : page
      if (!isRecord(item)) return []
      const { passage, ...result } = item
      return [{ ...result, content: stringValue(passage) ?? item.content }]
    })
    return searchResponse({}, items.slice(0, globals.searchResults))
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
