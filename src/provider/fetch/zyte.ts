import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const zyte = {
  id: "zyte" as const,
  weight: 67.4,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const payload = await apiJSON("https://api.zyte.com/v1/extract", signal, {
      headers: { Authorization: `Basic ${btoa(requireKey("zyte", key) + ":")}` },
      body: { ...settings, url, browserHtml: true },
    })
    if (!isRecord(payload)) throw new Error("Invalid Zyte response")
    if (typeof payload.statusCode === "number" && payload.statusCode >= 400)
      throw new Error(`Zyte target HTTP ${payload.statusCode}`)
    const finalURL = stringValue(payload.url)
    return { ...providerResult(payload.browserHtml, "html"), ...(finalURL ? { finalURL } : {}) }
  }),
} satisfies FetchProvider
