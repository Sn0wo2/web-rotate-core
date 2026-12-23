import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const diffbot = {
  id: "diffbot" as const,
  weight: 61,
  formats: ["html", "text"],
  run: fetchOne(async ({ settings, key, url, signal, format }) => {
    const endpoint = urlParams(new URL("https://api.diffbot.com/v3/article"), {
      paging: "false",
      discussion: "false",
      timeout: 30_000,
      ...settings,
      token: requireKey("diffbot", key),
      url,
      ...(format === "html" ? { fields: "html" } : {}),
    })
    const payload = await apiJSON(endpoint.toString(), signal, { label: "diffbot" })
    const item =
      isRecord(payload) && Array.isArray(payload.objects) && isRecord(payload.objects[0])
        ? payload.objects[0]
        : undefined
    return providerResult(format === "html" ? item?.html : item?.text, format)
  }),
} satisfies FetchProvider
