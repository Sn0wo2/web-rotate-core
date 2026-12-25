import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON, checkedResponseText } from "../../shared/http"
import { requireKey, urlParams } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const browserless = {
  id: "browserless" as const,
  weight: 40,
  formats: ["html", "markdown"],
  run: fetchOne(async ({ settings, key, url, signal, format }) => {
    const endpoint = urlParams(
      new URL(
        format === "html"
          ? "https://production-sfo.browserless.io/content"
          : "https://production-sfo.browserless.io/smart-scrape",
      ),
      { token: requireKey("browserless", key) },
    )
    if (format === "html") {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, url }),
        signal,
        redirect: "error",
      })
      return providerResult(await checkedResponseText(response, "browserless"), "html")
    }
    const payload = await apiJSON(endpoint.href, signal, {
      label: "browserless",
      body: { ...settings, url, formats: ["markdown"] },
    })
    return providerResult(isRecord(payload) ? payload.markdown : undefined, "markdown")
  }),
} satisfies FetchProvider
