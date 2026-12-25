import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const iqs = {
  id: "iqs" as const,
  weight: 40,
  formats: ["markdown", "html", "text"],
  run: fetchOne(async ({ settings, key, url, signal, format, globals }) => {
    const payload = await apiJSON("https://cloud-iqs.aliyuncs.com/readpage/basic", signal, {
      headers: { "X-API-Key": requireKey("iqs", key) },
      body: { ...settings, url, formats: [format], maxAge: globals.cacheWindowSeconds },
    })
    if (!isRecord(payload)) throw new Error("Invalid IQS response")
    const data = isRecord(payload.data) ? payload.data : {}
    if (typeof data.statusCode === "number" && data.statusCode >= 400)
      throw new Error(stringValue(data.errorMessage) ?? `IQS target HTTP ${data.statusCode}`)
    if (!data[format]) throw new Error(stringValue(payload.errorMessage) ?? "IQS returned empty content")
    const metadata = isRecord(data.metadata) ? data.metadata : {}
    const title = stringValue(metadata.title)
    const finalURL = stringValue(metadata.redirectedUrl)
    return { ...providerResult(data[format], format), ...(title ? { title } : {}), ...(finalURL ? { finalURL } : {}) }
  }),
} satisfies FetchProvider
