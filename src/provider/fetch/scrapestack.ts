import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapestack = {
  id: "scrapestack" as const,
  weight: 40,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.scrapestack.com/scrape"), {
      ...settings,
      url,
      access_key: requireKey("scrapestack", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "scrapestack")
    if (response.headers.get("content-type")?.includes("application/json"))
      throw new Error("Scrapestack returned JSON instead of HTML")
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
