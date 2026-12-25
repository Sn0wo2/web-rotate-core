import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { MCP_FETCH_TIMEOUT_MS, mcpJSON } from "../mcp"
import { stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchBatches, fetchOne, fetchPages, providerResult } from "./utils"

export const you = {
  id: "you" as const,
  weight: 67,
  keyless: true,
  keylessFormats: ["markdown"],
  keylessEnabled: (settings) => !Object.keys(settings).length,
  formats: ["html", "markdown"],
  run: async (input) => {
    const { settings, key, urls, signal, format, globals } = input
    if (!key)
      return fetchOne(async ({ url, signal }) => {
        const payload = await mcpJSON(
          "https://api.you.com/mcp/free",
          {},
          "you-extract",
          { url },
          signal,
          MCP_FETCH_TIMEOUT_MS,
        )
        const title = stringValue(get(payload, "output.title"))
        return {
          ...providerResult(get(payload, "output.contents.full_page.markdown"), "markdown"),
          ...(title ? { title } : {}),
        }
      })(input)
    return fetchBatches(urls, 10, globals, signal, async (batch) => {
      const payload = await apiJSON("https://ydc-index.io/v1/contents", signal, {
        label: "you",
        body: {
          crawl_timeout: 30,
          ...settings,
          max_age: globals.cacheWindowSeconds,
          urls: batch,
          formats: [format],
        },
        headers: { "X-API-Key": key },
      })
      return fetchPages(batch, payload, (item) => stringValue(item[format]), format)
    })
  },
} satisfies FetchProvider
