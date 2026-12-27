import { clamp } from "es-toolkit/math"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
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
  run: async ({ settings, key, queries: [query], signal, globals }) => {
    const payload = await apiJSON("https://api.deepseek.com/v1/tools/search", signal, {
      key: requireKey("deepseek", key),
      body: {
        ...settings,
        query: query.length > 10_000 ? Array.from(query).slice(0, 10_000).join("") : query,
        count: clamp(globals.searchResults, 1, 50),
      },
    })
    return searchResponse(payload)
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
