import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiBase, apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, responseOutputs, searchResponse } from "./utils"

const settingsSchema = z.looseObject({
  api: z.enum(["search", "answer"]).optional(),
  baseUrl: z.string().optional(),
  model: z.string().optional(),
})

export const doubao = {
  id: "doubao" as const,
  weight: 54,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { api, baseUrl: configuredBaseUrl, model, ...options } = settings
    if (api === "answer") {
      const answerModel = model?.trim()
      if (!answerModel) throw new Error("doubao answer API requires a non-empty model setting")
      const baseUrl = stringValue(configuredBaseUrl) ?? "https://ark.cn-beijing.volces.com/api/v3"
      const payload = await apiJSON(apiBase(baseUrl, "/responses"), signal, {
        label: "doubao response",
        body: {
          model: answerModel,
          input: queries[0],
          tools: [{ type: "web_search", sources: ["doubao"] }],
          stream: false,
        },
        key: requireKey("doubao", key),
      })
      const { answers, sources } = responseOutputs(payload)
      const answer = answers.join("\n\n")
      return answerResponse({ answer, response: payload }, sources, answer)
    }
    const [query] = queries
    const payload = await apiJSON("https://open.feedcoopapi.com/search_api/web_search", signal, {
      key: requireKey("doubao", key),
      body: {
        SearchType: "web",
        NeedSummary: true,
        ...options,
        Filter: { NeedUrl: true, ...(isRecord(options.Filter) ? options.Filter : {}) },
        Query: query.length > 100 ? Array.from(query).slice(0, 100).join("") : query,
        Count: clamp(globals.searchResults, 1, 100),
      },
    })
    const error: unknown = get(payload, "ResponseMetadata.Error")
    if (isRecord(error))
      throw new Error(stringValue(error.Message) ?? stringValue(error.Code) ?? "Doubao search failed")
    const rows: unknown = get(payload, "Result.WebResults")
    const results = (Array.isArray(rows) ? rows : []).filter(isRecord).map((item) => {
      return {
        url: stringValue(item.Url),
        title: stringValue(item.Title),
        summary: item.Summary,
        snippet: item.Snippet,
        published: item.PublishTime,
      }
    })
    return searchResponse(payload, results)
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
