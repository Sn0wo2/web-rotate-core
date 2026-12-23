import { pick } from "es-toolkit/object"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { USER_AGENT } from "../../shared/http"
import { scrapingbeeRequest, stringValue } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, searchResponse } from "./utils"

export const scrapingbee = {
  id: "scrapingbee" as const,
  weight: 48,
  run: async ({ settings, key, queries, signal }) => {
    const { api, ...options } = settings
    const { body, metadata } = await scrapingbeeRequest(
      api === "answer" ? "/api/v1/chatgpt" : "/api/v1/store/google",
      api === "answer"
        ? { ...pick(options, ["add_html", "country_code", "tag"]), prompt: queries[0], search: true }
        : { search: queries[0], ...options },
      key,
      signal,
      { Accept: "application/json", "User-Agent": USER_AGENT },
    )
    let payload: unknown
    try {
      payload = JSON.parse(body)
    } catch (error) {
      throw new Error("scrapingbee returned invalid JSON", { cause: error })
    }
    const result =
      api === "answer"
        ? answerResponse(
            payload,
            isRecord(payload) ? payload.citations : [],
            isRecord(payload)
              ? (stringValue(payload.results_markdown) ?? stringValue(payload.results_text) ?? payload.results_json)
              : undefined,
          )
        : searchResponse(
            payload,
            isRecord(payload) && Array.isArray(payload.organic_results) ? payload.organic_results : payload,
          )
    return Object.keys(metadata).length ? { ...result, metadata: { ...result.metadata, ...metadata } } : result
  },
} satisfies SearchProvider
