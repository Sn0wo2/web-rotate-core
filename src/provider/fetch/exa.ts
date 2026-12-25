import { z } from "zod"

import { sdkRequest } from "../../shared/http"
import { MCP_FETCH_TIMEOUT_MS, mcpCall } from "../mcp"
import { stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, fetchPages, providerResult } from "./utils"

const settingsSchema = z.looseObject({
  text: z.record(z.string(), z.unknown()).optional(),
})

export const exa = {
  id: "exa" as const,
  weight: 77,
  keyless: true,
  keylessEnabled: (settings) =>
    Object.keys(settings).every((name) => name === "text") &&
    Object.keys(settings.text ?? {}).every((name) => name === "maxCharacters"),
  formats: ["markdown"],
  options: settingsSchema,
  run: async (input) => {
    const { settings, key, urls, signal, format, globals } = input
    if (!key)
      return fetchOne(async ({ url, signal }) => {
        const result = await mcpCall(
          "https://mcp.exa.ai/mcp",
          {},
          "web_fetch_exa",
          {
            urls: [url],
            maxCharacters: settings.text?.maxCharacters,
          },
          signal,
          MCP_FETCH_TIMEOUT_MS,
        )
        const text = result.content.find((part) => part.type === "text")?.text
        const match = text?.match(/^# (.+)\r?\nURL: [^\r\n]+\r?\n\r?\n([\s\S]*)$/)
        return { ...providerResult(match ? match[2] : text, "markdown"), ...(match ? { title: match[1] } : {}) }
      })(input)
    const { default: Exa } = await import("exa-js")
    const client = new Exa(key)
    const payload = await sdkRequest(signal, () =>
      client.getContents(urls, {
        ...settings,
        maxAgeHours: Math.floor(globals.cacheWindowSeconds / 3600),
        text: { ...settings.text },
      }),
    )
    return fetchPages(urls, payload.results, (item) => stringValue(item.text), format)
  },
} satisfies FetchProvider<z.output<typeof settingsSchema>>
