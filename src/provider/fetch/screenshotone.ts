import { checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const screenshotone = {
  id: "screenshotone" as const,
  weight: 40,
  formats: ["html"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const endpoint = urlParams(new URL("https://api.screenshotone.com/take"), { ...settings, url, format: "html" })
    const response = await fetch(endpoint, {
      headers: { "X-Access-Key": requireKey("screenshotone", key) },
      signal,
      redirect: "error",
    })
    return providerResult(await checkedResponseText(response, "screenshotone"), "html")
  }),
} satisfies FetchProvider
