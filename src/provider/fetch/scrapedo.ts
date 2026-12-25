import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapedo = {
  id: "scrapedo" as const,
  weight: 91.2,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.scrape.do/"), {
      ...settings,
      url,
      token: requireKey("scrapedo", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "scrapedo")
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
