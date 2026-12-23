import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const linkup = {
  id: "linkup" as const,
  weight: 64,
  formats: ["markdown"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const {
      url: fetchURL,
      mode,
      renderJs,
      includeRawContent,
      includeRawHtml,
      extractImages,
      schema,
      instructions,
    }: Record<string, unknown> = { url, ...settings }
    const response = await apiJSON("https://api.linkup.so/v1/fetch", signal, {
      key: requireKey("linkup", key),
      body: {
        url: fetchURL,
        mode,
        renderJs,
        includeRawContent,
        includeRawHtml,
        extractImages,
        schema: schema === undefined || typeof schema === "string" ? schema : JSON.stringify(schema),
        instructions,
      },
    })
    return providerResult(stringValue(get(response, "content")) ?? stringValue(get(response, "markdown")), "markdown")
  }),
} satisfies FetchProvider
