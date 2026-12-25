import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const decodo = {
  id: "decodo" as const,
  weight: 66.6,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const payload = await apiJSON("https://data.decodo.com/v1/scrape", signal, {
      key: requireKey("decodo", key),
      body: { ...settings, url, target: "universal", parse: false },
    })
    const status: unknown = get(payload, "results[0].status_code")
    if (typeof status === "number" && status >= 400) throw new Error(`decodo target HTTP ${status}`)
    return providerResult(get(payload, "results[0].content"), "html")
  }),
} satisfies FetchProvider
