import { clamp } from "es-toolkit/math"
import pMap from "p-map"

import { checkedResponseText, HTTPError, timedSignal } from "../../shared/http"
import type { SearchProvider, SearchResult } from "./types"

const SERP_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

const SERP_ENGINES: Record<
  string,
  (input: {
    query: string
    count: number
    signal: AbortSignal
  }) => Promise<{ link?: string | undefined; title?: string | undefined; description?: string | undefined }[]>
> = {
  "google-serp": async ({ query, signal }) => {
    const { search, OrganicResult } = await import("google-sr")
    return search({
      query,
      parsers: [OrganicResult],
      noPartialResults: true,
      requestConfig: { signal: timedSignal(signal) },
    })
  },
  "bing-serp": async ({ query, count, signal }) => {
    const url = new URL("https://www.bing.com/search")
    url.searchParams.set("q", query)
    url.searchParams.set("format", "rss")
    url.searchParams.set("count", String(clamp(count, 1, 30)))
    url.searchParams.set("mkt", "en-US")
    const response = await fetch(url, {
      headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": SERP_USER_AGENT },
      signal: timedSignal(signal),
    })
    const { XMLParser } = await import("fast-xml-parser")
    const channel = new XMLParser({ ignoreAttributes: true }).parse(await checkedResponseText(response, "bing rss"))
      ?.rss?.channel
    const items = Array.isArray(channel?.item) ? channel.item : channel?.item ? [channel.item] : []
    if (!items.length) throw new HTTPError(response.status, `bing rss returned ${response.status} with no items`)
    return items
  },
  "duckduckgo-serp": async ({ query }) => {
    const { search, SafeSearchType } = await import("duck-duck-scrape")
    const { results } = await search(
      query,
      { safeSearch: SafeSearchType.OFF },
      {
        headers: { "User-Agent": SERP_USER_AGENT },
        timeout: 30_000,
        response_timeout: 30_000,
        use_proxy_from_env_var: false,
      },
    )
    return results.map(({ url, title, description }) => {
      return { link: url, title, description }
    })
  },
}

export const native = {
  id: "native" as const,
  weight: 0,
  keyless: true,
  run: async ({ queries, signal, globals }) => {
    const count = clamp(globals.searchResults, 1, 100)
    const groups = await pMap(
      queries,
      async (query): Promise<SearchResult[]> => {
        for (const [provider, search] of Object.entries(SERP_ENGINES)) {
          try {
            const parsed = (await search({ query, count, signal }))
              .slice(0, count)
              .flatMap(({ link, title, description }) =>
                link
                  ? [
                      {
                        url: link,
                        ...(title ? { title } : {}),
                        ...(description ? { snippets: [description] } : {}),
                        provider,
                        queries: [query],
                      },
                    ]
                  : [],
              )
            if (parsed.length) return parsed
          } catch (error) {
            if (signal.aborted) throw error
          }
        }
        throw new Error("all native SERP engines failed")
      },
      { concurrency: globals.concurrency, signal },
    )
    return { results: groups.flat() }
  },
} satisfies SearchProvider
