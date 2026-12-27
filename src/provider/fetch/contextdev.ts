import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const contextdev = {
  id: "contextdev" as const,
  weight: 88.4,
  formats: ["html", "markdown"],
  run: fetchOne(async ({ settings, key, url, signal, globals, format }) => {
    const options = { ...settings, url, maxAgeMs: Math.min(globals.cacheWindowSeconds, 31_536_000) * 1000 }
    const token = requireKey("contextdev", key)
    if (format === "markdown") {
      const payload = await apiJSON("https://api.context.dev/v1/web/scrape", signal, {
        key: token,
        body: { ...options, formats: { markdown: true } },
      })
      const markdown = isRecord(payload) && isRecord(payload.markdown) ? payload.markdown.data : undefined
      return providerResult(markdown, "markdown")
    }
    const endpoint = urlParams(new URL("https://api.context.dev/v1/web/scrape/html"), options)
    const payload = await apiJSON(endpoint.href, signal, { key: token, label: "contextdev" })
    return providerResult(isRecord(payload) ? payload.html : undefined, "html")
  }),
} satisfies FetchProvider
