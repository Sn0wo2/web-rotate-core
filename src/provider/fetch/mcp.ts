import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { MCP_FETCH_TIMEOUT_MS, mcpSettings, runMcpTool } from "../mcp"
import { firstList, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

const settingsSchema = mcpSettings.safeExtend({
  urlParam: z.string().min(1).optional(),
  formatParam: z.string().min(1).optional(),
  format: z.enum(["markdown", "text", "html"]).optional(),
})

export const mcp = {
  id: "mcp" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  formats: ["markdown", "text", "html"],
  options: settingsSchema,
  run: fetchOne<z.output<typeof settingsSchema>>(async ({ settings, key, url, format, signal }) => {
    const { urlParam, formatParam } = settings
    const payload = await runMcpTool(
      settings,
      key,
      "web_fetch",
      {
        ...(formatParam && { [formatParam]: format }),
        [urlParam ?? "url"]: url,
      },
      signal,
      MCP_FETCH_TIMEOUT_MS,
    )
    const item = firstList(payload)[0] ?? payload
    const fallback = settings.format ?? (formatParam ? format : "markdown")
    if (!isRecord(item)) return providerResult(item, fallback)
    const title = stringValue(item.title)
    const actual =
      item.format === "text" || item.format === "markdown" || item.format === "html" ? item.format : fallback
    const field = ([format, "markdown", "text", "html"] as const).find((name) => stringValue(item[name]))
    return {
      ...providerResult(field ? item[field] : item.content, field ?? actual),
      ...(title && { title }),
    }
  }),
} satisfies FetchProvider<z.output<typeof settingsSchema>>
