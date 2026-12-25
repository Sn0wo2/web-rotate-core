import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scraperapi = {
  id: "scraperapi" as const,
  weight: 71.2,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.scraperapi.com/"), {
      ...settings,
      url,
      api_key: requireKey("scraperapi", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "scraperapi")
    if (response.headers.get("content-type")?.includes("application/json"))
      throw new Error("scraperapi returned JSON instead of HTML")
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
