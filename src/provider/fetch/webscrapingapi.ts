import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const webscrapingapi = {
  id: "webscrapingapi" as const,
  weight: 86.9,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.webscrapingapi.com/v2"), {
      ...settings,
      api_key: requireKey("webscrapingapi", key),
      url,
      json_response: 0,
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    return providerResult(await checkedResponseText(response, "webscrapingapi"), "html")
  }),
} satisfies FetchProvider
