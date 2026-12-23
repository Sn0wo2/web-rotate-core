import get from "es-toolkit/compat/get"
import { z } from "zod"

import { sdkRequest } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

const settingsSchema = z.looseObject({
  cache: z.looseObject({ maxAgeSeconds: z.number().optional() }).optional(),
  outputs: z.record(z.string(), z.unknown()).optional(),
})

export const hyperbrowser = {
  id: "hyperbrowser" as const,
  weight: 56,
  formats: ["html", "markdown"],
  options: settingsSchema,
  run: fetchOne(async ({ settings, key, url, signal, format, globals }) => {
    const { Hyperbrowser } = await import("@hyperbrowser/sdk")
    const client = new Hyperbrowser({
      apiKey: requireKey("hyperbrowser", key),
      baseUrl: "https://api.hyperbrowser.ai",
    })
    const payload = await sdkRequest(signal, () =>
      client.web.fetch({
        ...settings,
        url,
        cache: {
          ...settings.cache,
          maxAgeSeconds: globals.cacheWindowSeconds,
        },
        outputs: {
          ...settings.outputs,
          formats: [format as "html" | "markdown"],
        },
      }),
    )
    return providerResult(stringValue(get(payload, ["data", format])), format)
  }),
} satisfies FetchProvider<z.output<typeof settingsSchema>>
