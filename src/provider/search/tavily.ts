import { clamp } from "es-toolkit/math"
import { mapKeys } from "es-toolkit/object"
import { snakeCase } from "es-toolkit/string"

import { apiJSON, REQUEST_TIMEOUT_MS } from "../../shared/http"
import { mcpJSON } from "../mcp"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, searchResponse } from "./utils"

export const tavily = {
  id: "tavily" as const,
  weight: 67,
  keyless: true,
  keylessEnabled: (settings) => settings.api !== "answer",
  run: async ({ settings, key, queries, signal, globals }) => {
    const { api, ...providerSettings } = settings
    if (api === "answer") requireKey("tavily", key)
    if (key && api !== "answer" && !Object.keys(providerSettings).length) {
      const payload = await mcpJSON(
        `https://mcp.tavily.com/mcp/?tavilyApiKey=${key}`,
        {},
        "tavily_search",
        {
          query: queries[0],
          search_depth: "basic",
          max_results: clamp(globals.searchResults, 1, 20),
        },
        signal,
      )
      return searchResponse(payload)
    }
    const {
      timeout,
      sessionId,
      humanId,
      clientName = "web-rotate-core",
      maxAgeHours,
      maxHours,
      ...options
    } = providerSettings
    const requestOptions = mapKeys(options, (_, name) => snakeCase(name))
    const header = (name: string, value: unknown) =>
      typeof value === "string" || typeof value === "number" ? { [name]: String(value) } : {}
    const payload = await apiJSON("https://api.tavily.com/search", signal, {
      key,
      body: {
        query: queries[0],
        search_depth: "basic",
        chunks_per_source: 1,
        include_answer: api === "answer",
        include_raw_content: false,
        auto_parameters: false,
        topic: "general",
        max_results: clamp(globals.searchResults, 1, 20),
        ...(maxAgeHours !== undefined || maxHours !== undefined ? { max_age_hours: maxAgeHours ?? maxHours } : {}),
        ...requestOptions,
      },
      headers: {
        ...(key
          ? { "X-Client-Source": "tavily-js" }
          : {
              "X-Tavily-Access-Mode": "keyless",
              "X-Client-Source": "tavily-js-keyless",
            }),
        ...header("X-Client-Name", clientName),
        ...header("X-Session-Id", sessionId),
        ...header("X-Human-Id", humanId),
      },
      timeoutMs:
        typeof timeout === "number" && timeout > 0 ? Math.min(REQUEST_TIMEOUT_MS, timeout * 1000) : REQUEST_TIMEOUT_MS,
    })
    return api === "answer" || requestOptions.include_answer
      ? answerResponse(payload, payload)
      : searchResponse(payload)
  },
} satisfies SearchProvider
