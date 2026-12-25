import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchBatches, fetchPages } from "./utils"

export const radius = {
  id: "radius" as const,
  weight: 75,
  formats: ["markdown"],
  run: async ({ settings, key, urls, signal, format, globals }) => {
    const apiKey = requireKey("radius", key)
    return await fetchBatches(urls, 10, globals, signal, async (batch) =>
      fetchPages(
        batch,
        await apiJSON("https://radius.pi.dev/v1/web_fetch", signal, {
          key: apiKey,
          body: { output: "full", ...settings, urls: batch },
        }),
        (item) => stringValue(item.fullContent) ?? stringValue(item.text),
        format,
      ),
    )
  },
} satisfies FetchProvider
