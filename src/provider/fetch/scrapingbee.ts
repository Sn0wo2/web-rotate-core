import { scrapingbeeRequest } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const scrapingbee = {
  id: "scrapingbee" as const,
  weight: 85.2,
  formats: ["html", "markdown", "text"],
  run: fetchOne(async ({ settings, key, url, signal, format }) => {
    const { body, metadata } = await scrapingbeeRequest(
      "/api/v1/",
      {
        forward_headers_pure: true,
        render_js: true,
        ...settings,
        ...(format === "markdown"
          ? { return_page_markdown: true }
          : format === "text"
            ? { return_page_text: true }
            : {}),
        url,
      },
      key,
      signal,
      { Accept: "application/json, text/plain, */*", "User-Agent": "ScrapingBee-Node/2.0.0" },
    )
    return providerResult(body, format, metadata)
  }),
} satisfies FetchProvider
