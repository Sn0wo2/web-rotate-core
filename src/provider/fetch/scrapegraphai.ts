import get from "es-toolkit/compat/get"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapegraphai = {
  id: "scrapegraphai" as const,
  weight: 88.7,
  formats: ["markdown"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const { mode = "normal", ...options } = settings
    const payload = await apiJSON("https://v2-api.scrapegraphai.com/api/scrape", signal, {
      headers: { "SGAI-APIKEY": requireKey("scrapegraphai", key) },
      body: { ...options, url, formats: [{ type: "markdown", mode }] },
    })
    const data: unknown = get(payload, "results.markdown.data")
    return providerResult(
      Array.isArray(data) ? data.filter((item) => typeof item === "string").join("\n\n") : data,
      "markdown",
    )
  }),
} satisfies FetchProvider
