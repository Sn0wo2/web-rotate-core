import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapingdog = {
  id: "scrapingdog" as const,
  weight: 37,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.scrapingdog.com/scrape"), {
      ...settings,
      url,
      api_key: requireKey("scrapingdog", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "scrapingdog")
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
