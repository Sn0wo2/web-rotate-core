import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { firstList, requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

const settingsSchema = z.strictObject({
  localization: z.string().optional(),
  need_content: z.boolean().optional(),
})

export const deepseek = {
  id: "deepseek" as const,
  weight: 69,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const payload = await apiJSON("https://api.deepseek.com/v1/tools/search", signal, {
      key: requireKey("deepseek", key),
      body: { ...settings, query: queries[0], count: clamp(globals.searchResults, 1, 50) },
    })
    return searchResponse(
      payload,
      firstList(payload)
        .filter(isRecord)
        .map((item) => {
          return {
            ...item,
            content: stringValue(item.content) ?? stringValue(item.summary) ?? stringValue(item.snippet),
          }
        }),
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
