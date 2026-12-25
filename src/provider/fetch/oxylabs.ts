import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const oxylabs = {
  id: "oxylabs" as const,
  weight: 48.4,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const payload = await apiJSON("https://webapi.oxylabs.io/v1/scrape", signal, {
      key: requireKey("oxylabs", key),
      body: { ...settings, url, output: ["html"] },
    })
    const status: unknown = get(payload, "results[0].status_code")
    if (typeof status === "number" && status >= 400) throw new Error(`oxylabs target HTTP ${status}`)
    return providerResult(get(payload, "results[0].html"), "html")
  }),
} satisfies FetchProvider
