import { mapKeys, pick } from "es-toolkit/object"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { snakeCase } from "es-toolkit/string"

import { apiJSON, REQUEST_TIMEOUT_MS } from "../../shared/http"
import { MCP_FETCH_TIMEOUT_MS, mcpJSON } from "../mcp"
import { stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchBatches, fetchPages } from "./utils"

export const tavily = {
  id: "tavily" as const,
  weight: 68,
  keyless: true,
  formats: ["text", "markdown"],
  run: async ({ settings, key, urls, signal, format, globals }) => {
    if (key && !Object.keys(settings).length) {
      return await fetchBatches(urls, 20, globals, signal, async (batch) => {
        const payload = await mcpJSON(
          `https://mcp.tavily.com/mcp/?tavilyApiKey=${key}`,
          {},
          "tavily_extract",
          { urls: batch, extract_depth: "advanced", format },
          signal,
          MCP_FETCH_TIMEOUT_MS,
        )
        return fetchPages(batch, payload, (item) => stringValue(item.raw_content) ?? stringValue(item.content), format)
      })
    }
    const { timeout, sessionId, humanId, clientName, ...options } = settings
    const header = (name: string, value: unknown) =>
      typeof value === "string" || typeof value === "number" ? { [name]: String(value) } : {}
    return await fetchBatches(urls, 20, globals, signal, async (batch) => {
      const response = await apiJSON("https://api.tavily.com/extract", signal, {
        key,
        body: {
          urls: batch,
          extract_depth: "advanced",
          format,
          timeout,
          ...mapKeys(options, (_, name) => snakeCase(name)),
        },
        headers: {
          ...(key
            ? { "X-Client-Source": "tavily-js" }
            : {
                "X-Tavily-Access-Mode": "keyless",
                "X-Client-Source": "tavily-js-keyless",
              }),
          ...header("X-Session-Id", sessionId),
          ...header("X-Human-Id", humanId),
          ...header("X-Client-Name", clientName),
        },
        timeoutMs:
          typeof timeout === "number" && timeout > 0
            ? Math.min(REQUEST_TIMEOUT_MS, timeout * 1000)
            : REQUEST_TIMEOUT_MS,
      })
      const payload = isRecord(response) ? response : {}
      return fetchPages(
        batch,
        {
          results: (Array.isArray(payload.results) ? payload.results : [])
            .filter(isRecord)
            .map((item) => pick(item, ["url", "title", "raw_content", "images", "favicon"])),
          failed_results: (Array.isArray(payload.failed_results) ? payload.failed_results : [])
            .filter(isRecord)
            .map((item) => pick(item, ["url", "error"])),
        },
        (item) => stringValue(item.raw_content),
        format,
      )
    })
  },
} satisfies FetchProvider
