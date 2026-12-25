import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const string = {
  id: "string" as const,
  weight: 99.8,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const payload = await apiJSON("https://request.usestring.ai/v1/fetch", signal, {
      key: requireKey("string", key),
      body: { ...settings, url, method: "GET", format: "json" },
    })
    if (!isRecord(payload)) throw new Error("Invalid String fetch response")
    if (typeof payload.statusCode === "number" && payload.statusCode >= 400)
      throw new Error(`String target HTTP ${payload.statusCode}`)
    const finalURL = stringValue(payload.finalUrl)
    return { ...providerResult(payload.data, "html"), ...(finalURL ? { finalURL } : {}) }
  }),
} satisfies FetchProvider
