import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const browserbase = {
  id: "browserbase" as const,
  weight: 22.8,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const payload = await apiJSON("https://api.browserbase.com/v1/fetch", signal, {
      headers: { "X-BB-API-Key": requireKey("browserbase", key) },
      body: { ...settings, url },
    })
    if (!isRecord(payload) || typeof payload.content !== "string") throw new Error("Invalid Browserbase fetch response")
    if (typeof payload.statusCode === "number" && payload.statusCode >= 400)
      throw new Error(`Browserbase target HTTP ${payload.statusCode}`)
    return providerResult(
      payload.encoding === "base64" ? Buffer.from(payload.content, "base64").toString("utf8") : payload.content,
      "html",
    )
  }),
} satisfies FetchProvider
