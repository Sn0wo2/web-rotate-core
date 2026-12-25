import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapeit = {
  id: "scrapeit" as const,
  weight: 40,
  formats: ["markdown", "html"],
  run: fetchOne(async ({ settings, key, url, signal, format }) => {
    const payload = await apiJSON("https://api.scrapeit.io/api/v1/scrape/web", signal, {
      headers: { "x-api-key": requireKey("scrapeit", key) },
      body: { ...settings, url, outputFormat: [format] },
    })
    return providerResult(get(payload, `data.content.${format}`), format)
  }),
} satisfies FetchProvider
