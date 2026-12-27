import get from "es-toolkit/compat/get"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { mcpSettings, runMcpTool } from "../mcp"
import { firstList } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

const settingsSchema = mcpSettings.safeExtend({
  queryParam: z.string().min(1).optional(),
  countParam: z.string().min(1).optional(),
  fields: z
    .strictObject({
      url: z.string().min(1),
      title: z.string().min(1).optional(),
      content: z.string().min(1).optional(),
    })
    .optional(),
})

export const mcp = {
  id: "mcp" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  options: settingsSchema,
  run: async ({ settings, key, queries, signal, globals }) => {
    const { queryParam, countParam, fields } = settings
    const payload = await runMcpTool(
      settings,
      key,
      "web_search",
      {
        ...(countParam && { [countParam]: globals.searchResults }),
        [queryParam ?? "query"]: queries[0],
      },
      signal,
    )
    if (typeof payload === "string") return { results: [], answer: payload }
    const rows = fields
      ? firstList(payload)
          .filter(isRecord)
          .map((row) => ({
            url: get(row, fields.url),
            title: get(row, fields.title ?? "title"),
            content: get(row, fields.content ?? "content"),
          }))
      : undefined
    const response = searchResponse(payload, rows)
    if (!response.results.length && !response.answer) throw new Error("MCP search returned no results")
    return response
  },
} satisfies SearchProvider<z.output<typeof settingsSchema>>
