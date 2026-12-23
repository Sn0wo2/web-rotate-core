import { z } from "zod"

import { sdkRequest } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchPages } from "./utils"

const settingsSchema = z.looseObject({
  text: z.record(z.string(), z.unknown()).optional(),
})

export const exa = {
  id: "exa" as const,
  weight: 77,
  formats: ["markdown"],
  options: settingsSchema,
  run: async ({ settings, key, urls, signal, format, globals }) => {
    const { default: Exa } = await import("exa-js")
    const client = new Exa(requireKey("exa", key))
    const payload = await sdkRequest(signal, () =>
      client.getContents(urls, {
        ...settings,
        maxAgeHours: Math.floor(globals.cacheWindowSeconds / 3600),
        text: { ...settings.text },
      }),
    )
    return fetchPages(urls, payload.results, (item) => stringValue(item.text), format)
  },
} satisfies FetchProvider<z.output<typeof settingsSchema>>
