import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { firstList, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

const settingsSchema = z.object({
  language: z
    .string()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9-]{0,62}$/)
    .optional(),
})

export const wikipedia = {
  id: "wikipedia" as const,
  weight: 40,
  keyless: true,
  optIn: true,
  options: settingsSchema,
  run: async ({ settings, queries, signal, globals }) => {
    const host = `https://${settings.language ?? "en"}.wikipedia.org`
    const endpoint = urlParams(new URL("/w/rest.php/v1/search/page", host), {
      q: queries[0],
      limit: clamp(globals.searchResults, 1, 100),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "wikipedia" })
    return searchResponse(
      payload,
      firstList(payload)
        .filter(isRecord)
        .flatMap((page) => {
          const key = stringValue(page.key)
          return key
            ? [
                {
                  url: host + "/wiki/" + encodeURIComponent(key),
                  title: page.title,
                  content: stringValue(page.excerpt)?.replace(/<\/?span\b[^>]*>/g, "") || page.description,
                },
              ]
            : []
        }),
    )
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
