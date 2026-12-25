import { clamp } from "es-toolkit/math"
import { pick } from "es-toolkit/object"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { sdkRequest } from "../../shared/http"
import { mcpCall } from "../mcp"
import { requireKey } from "../utils"
import type { SearchProvider } from "./types"
import { answerResponse, searchResponse } from "./utils"

const settingsSchema = z.looseObject({
  api: z.enum(["search", "answer"]).optional(),
  objective: z.string().trim().min(1).max(4096).optional(),
  contents: z.record(z.string(), z.unknown()).optional(),
})
const MCP_RESULT_SEPARATOR = /\n\n---\n\n/
const URL_LINE = /^URL:\s*(.+)$/m
const TITLE_LINE = /^Title:\s*(.+)$/m
const CONTENT_LINE = /^(?:Highlights|Text):\s*([\s\S]*)$/m
const PUBLISHED_LINE = /^Published:\s*(.+)$/m

export const exa = {
  id: "exa" as const,
  weight: 82,
  keyless: true,
  keylessEnabled: (settings) => settings.api !== "answer",
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { api, objective, ...options } = settings
    if (api === "answer") {
      const { default: Exa } = await import("exa-js")
      const client = new Exa(requireKey("exa", key))
      const answerOptions: Record<string, unknown> = pick(options, [
        "text",
        "model",
        "systemPrompt",
        "outputSchema",
        "userLocation",
        "userIdentifier",
      ])
      const payload = await sdkRequest(signal, (requestSignal) =>
        client.answer(queries[0], { ...answerOptions, stream: false }, { signal: requestSignal }),
      )
      return answerResponse(payload, payload.citations ?? [], payload.answer)
    }
    if (!key) {
      const result = await mcpCall(
        "https://mcp.exa.ai/mcp",
        {},
        "web_search_exa",
        {
          query: queries[0],
          objective: objective ?? queries[0].slice(0, 4096),
          numResults: clamp(globals.searchResults, 1, 100),
        },
        signal,
      )
      if (result.structuredContent != null) return searchResponse(result.structuredContent)
      const text = result.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n---\n\n")
      const blocks: Record<string, unknown>[] = []
      for (const block of text?.split(MCP_RESULT_SEPARATOR) ?? []) {
        const url = block.match(URL_LINE)?.[1]?.trim()
        if (url)
          blocks.push({
            url,
            title: block.match(TITLE_LINE)?.[1]?.trim(),
            content: block.match(CONTENT_LINE)?.[1]?.trim(),
            publish_date: block.match(PUBLISHED_LINE)?.[1]?.trim(),
          })
      }
      return blocks.length ? searchResponse(blocks) : { results: [], ...(text ? { metadata: { text } } : {}) }
    }
    const contents: Record<string, unknown> =
      settings.type === "lite"
        ? pick(settings.contents ?? {}, ["text", "highlights", "snapshotAsOf"])
        : (settings.contents ?? {})
    if (settings.type === "lite" && isRecord(contents.text)) contents.text = pick(contents.text, ["maxCharacters"])
    const { default: Exa } = await import("exa-js")
    const client = new Exa(key)
    const payload = await sdkRequest(signal, () =>
      client.search(queries[0], {
        type: "auto",
        ...options,
        numResults: clamp(globals.searchResults, 1, 100),
        contents: {
          highlights: { maxCharacters: 1000 },
          ...contents,
          ...(settings.type === "lite" ? {} : { maxAgeHours: Math.floor(globals.cacheWindowSeconds / 3600) }),
        },
      }),
    )
    return searchResponse(payload)
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
