import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapingfish = {
  id: "scrapingfish" as const,
  weight: 40,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.scrapingfish.com/api/v1/"), {
      ...settings,
      url,
      api_key: requireKey("scrapingfish", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    return providerResult(await checkedResponseText(response, "scrapingfish"), "html")
  }),
} satisfies FetchProvider
