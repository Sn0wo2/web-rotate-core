import { clamp } from "es-toolkit/math"
import { omit, pick } from "es-toolkit/object"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import pMap from "p-map"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, responseOutputs, searchResponse } from "./utils"

const settingsSchema = z.looseObject({
  api: z.string().optional(),
  search_context_size: z.string().optional(),
  search_type: z.string().optional(),
  max_tokens: z.number().optional(),
  max_tokens_per_page: z.number().optional(),
})
export const perplexity = {
  id: "perplexity" as const,
  weight: 83,
  weightFor: (settings) => (settings.api !== "answer" && settings.search_type === "web" ? 84 : undefined),
  batchSize: 5,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { api, search_context_size: _contextSize, ...options } = settings
    if (api === "answer") {
      const {
        search_type,
        max_tokens_per_page: _pageTokens,
        max_tokens,
        model,
        reasoning_effort,
        num_search_results,
        web_search_options,
        ...answerOptions
      } = options
      const filterKeys = [
        "search_domain_filter",
        "search_recency_filter",
        "search_after_date_filter",
        "search_before_date_filter",
        "last_updated_after_filter",
        "last_updated_before_filter",
      ] as const
      const filters = pick(answerOptions, filterKeys)
      const web = isRecord(web_search_options) ? web_search_options : {}
      const sonar = typeof model === "string" && model.startsWith("sonar")
      const body = {
        effort: search_type === "pro" || model === "sonar-pro" ? "low" : "fast",
        ...(sonar ? {} : { model }),
        max_output_tokens: max_tokens,
        ...(reasoning_effort ? { reasoning: { effort: reasoning_effort } } : {}),
        tools: [
          {
            type: "web_search",
            max_results: num_search_results ?? web.num_search_results ?? clamp(globals.searchResults, 1, 20),
            ...(Object.keys(filters).length ? { filters } : {}),
          },
        ],
        ...omit(answerOptions, filterKeys),
        stream: false,
      }
      const responses = await pMap(
        queries,
        async (query) => {
          const payload = await apiJSON("https://api.perplexity.ai/v1/agent", signal, {
            key: requireKey("perplexity", key),
            body: { ...body, input: query },
          })
          const { answers, sources } = responseOutputs(payload)
          if (isRecord(payload) && Array.isArray(payload.output)) {
            for (const item of payload.output) {
              if (isRecord(item) && item.type === "search_results" && Array.isArray(item.results))
                sources.push(...item.results)
            }
          }
          return answerResponse(payload, sources, (isRecord(payload) && payload.output_text) || answers.join("\n\n"))
        },
        { concurrency: globals.concurrency, signal },
      )
      const answers = responses.flatMap((response) => (response.answer ? [response.answer] : []))
      const citations = responses.flatMap((response) => response.citations ?? [])
      return {
        results: responses.flatMap((response) => response.results),
        ...(answers.length ? { answer: answers.join("\n\n") } : {}),
        ...(citations.length ? { citations } : {}),
      }
    }

    const payload = await apiJSON("https://api.perplexity.ai/search", signal, {
      key: requireKey("perplexity", key),
      body: {
        search_type: "fast",
        ...omit(options, ["model", "messages", "context_size"]),
        query: queries.length === 1 ? queries[0] : queries,
        max_results: clamp(globals.searchResults, 1, options.search_type === "people" ? 50 : 20),
      },
    })
    return searchResponse(payload)
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
