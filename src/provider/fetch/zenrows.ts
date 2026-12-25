import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const zenrows = {
  id: "zenrows" as const,
  weight: 37.6,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.zenrows.com/v1/"), {
      ...settings,
      url,
      apikey: requireKey("zenrows", key),
    })
    const response = await fetch(endpoint, { signal, redirect: "error" })
    const html = await checkedResponseText(response, "zenrows")
    return providerResult(html, "html")
  }),
} satisfies FetchProvider
