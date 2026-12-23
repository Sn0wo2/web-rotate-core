import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiBase, apiJSON, TARGET_USER_AGENT } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

const settingsSchema = z.looseObject({
  baseUrl: z.url().optional(),
  onlyMainContent: z.boolean().optional(),
  timeout: z.number().int().positive().optional(),
  waitFor: z.number().int().nonnegative().optional(),
  includeTags: z.array(z.string()).optional(),
  excludeTags: z.array(z.string()).optional(),
})

export const nous = {
  id: "nous" as const,
  weight: 81.2,
  formats: ["html", "markdown"],
  options: settingsSchema,
  run: fetchOne(async ({ settings, key, url, signal, format, globals }) => {
    const { baseUrl = "https://firecrawl-gateway.nousresearch.com", onlyMainContent, ...options } = settings
    const providerFormat = format === "html" ? "html" : "markdown"
    const payload = await apiJSON(apiBase(baseUrl, "/v2/scrape"), signal, {
      key: requireKey("nous", key),
      body: {
        ...options,
        url: url.trim(),
        onlyMainContent: onlyMainContent ?? providerFormat === "markdown",
        headers: { "User-Agent": TARGET_USER_AGENT },
        maxAge: globals.cacheWindowSeconds * 1000,
        formats: [providerFormat],
      },
    })
    const response = isRecord(payload) ? payload : {}
    if (!response.success) {
      const error = response.error ?? response.message
      throw new Error(
        (typeof error === "string" ? error : isRecord(error) ? stringValue(error.message) : undefined) ??
          "Nous Portal scrape failed",
      )
    }
    const document = isRecord(response.data) ? response.data : {}
    return providerResult(
      stringValue(providerFormat === "html" ? (document.html ?? document.rawHtml) : document.markdown),
      providerFormat,
    )
  }),
} satisfies FetchProvider<z.output<typeof settingsSchema>>
