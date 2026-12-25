import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const crawlbase = {
  id: "crawlbase" as const,
  weight: 40,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.crawlbase.com/"), {
      ...settings,
      url,
      token: requireKey("crawlbase", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "crawlbase")
    const status = response.headers.get("cb_status") ?? response.headers.get("pc_status")
    if (status && !status.startsWith("2")) throw new Error(`Crawlbase target status ${status}`)
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
