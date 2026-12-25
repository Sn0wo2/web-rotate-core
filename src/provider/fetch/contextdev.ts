import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const contextdev = {
  id: "contextdev" as const,
  weight: 88.4,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.context.dev/v1/web/scrape/html"), {
      ...settings,
      url,
      maxAgeMs: globals.cacheWindowSeconds * 1000,
    })
    const payload = await apiJSON(endpoint.href, signal, { key: requireKey("contextdev", key), label: "contextdev" })
    return providerResult(isRecord(payload) ? payload.html : undefined, "html")
  }),
} satisfies FetchProvider
