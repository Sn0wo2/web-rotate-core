import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { omit } from "es-toolkit/object"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiBase, apiJSON } from "../../shared/http"
import { mcpJSON } from "../mcp"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, searchResponse } from "./utils"

const settingsSchema = z.looseObject({
  api: z.enum(["search", "answer", "mcp"]).optional(),
  baseUrl: z.string().optional(),
  model: z.string().optional(),
  web_search: z.record(z.string(), z.unknown()).optional(),
})

export const zhipu = {
  id: "zhipu" as const,
  weight: 60,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { api, baseUrl: configuredBaseUrl, model, web_search, ...options } = settings
    const baseUrl = stringValue(configuredBaseUrl) ?? "https://open.bigmodel.cn/api/paas/v4"
    if (api === "mcp") {
      const result: unknown = await mcpJSON(
        new URL("/api/mcp/web_search_prime/mcp", baseUrl).href,
        { Authorization: `Bearer ${requireKey("zhipu", key)}` },
        "web_search_prime",
        { ...options, search_query: queries[0] },
        signal,
      )
      const payload: unknown = typeof result === "string" ? JSON.parse(result) : result
      const response = searchResponse(payload, isRecord(payload) ? payload.search_result : undefined)
      response.results = response.results.slice(0, globals.searchResults)
      return response
    }
    if (api === "answer") {
      const answerModel = model?.trim()
      if (!answerModel) throw new Error("zhipu answer API requires a non-empty model setting")
      const payload = await apiJSON(apiBase(baseUrl, "/chat/completions"), signal, {
        label: "zhipu chat completion",
        body: {
          model: answerModel,
          messages: [{ role: "user", content: queries[0] }],
          tools: [{ type: "web_search", web_search: { enable: true, search_result: true, ...web_search } }],
          stream: false,
        },
        key: requireKey("zhipu", key),
      })
      const results = isRecord(payload) && Array.isArray(payload.web_search) ? payload.web_search : []
      return answerResponse(payload, results, get(payload, "choices.0.message.content"))
    }
    const international = new URL(baseUrl).hostname === "api.z.ai"
    const payload = await apiJSON(apiBase(baseUrl, "/web_search"), signal, {
      label: "zhipu web search",
      body: {
        search_engine: international ? "search-prime" : "search_std",
        ...(international ? omit(options, ["search_intent"]) : { search_intent: false, ...options }),
        search_query: queries[0],
        count: clamp(globals.searchResults, 1, 50),
      },
      key: requireKey("zhipu", key),
    })
    const results = isRecord(payload) && Array.isArray(payload.search_result) ? payload.search_result : []
    return searchResponse(payload, results)
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
