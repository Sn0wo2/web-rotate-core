import { omit } from "es-toolkit/object"
import type { LRUCache } from "lru-cache"
import pMap from "p-map"

import type { CleanupEngine } from "../../shared/config"
import { RotateConfigError } from "../../shared/config"
import { HTTPError, INVALID_REQUEST_STATUSES } from "../../shared/http"
import { accessToken } from "../oauth"
import { BLOCKED_ROUTE_ERROR, resolveRoutes, usageEntry } from "../rotation"
import type { AttemptDiagnostics, ProviderUsage, URLList } from "../types"
import { convertContent } from "./cleanup"
import { FETCH_PROVIDERS } from "./index"
import { fetchImage } from "./native"
import type { FetchFormat, FetchOutcome, FetchPage, FetchProvider, FetchProviderConfigBase } from "./types"

const IMAGE_EXT = /\.(?:avif|bmp|gif|heic|heif|ico|jfif|jpe?g|png|tiff?|webp)$/i

export type FetchProviderConfig<P extends readonly FetchProvider[] = []> = {
  cache?: LRUCache<string, NonNullable<unknown>> | undefined
  cacheWindowSeconds?: number | undefined
  providers?: (FetchProviderConfigBase<typeof FETCH_PROVIDERS> & FetchProviderConfigBase<NoInfer<P>>) | undefined
  cleanup?: CleanupEngine | undefined
  prefer?: "keyed" | "keyless" | undefined
  concurrency?: number | undefined
  maxAttempts?: number | undefined
}

export type DefaultFetchProviderConfig = FetchProviderConfig

export const DEFAULT_FETCH_PROVIDER_CONFIG: DefaultFetchProviderConfig = {}

export async function fetchWeb<P extends readonly FetchProvider[] = []>({
  urls,
  format,
  offset,
  maxChars,
  signal,
  config = {},
  implementations,
}: {
  urls: URLList
  format: FetchFormat
  offset?: number | undefined
  maxChars?: number | undefined
  signal: AbortSignal
  config?: FetchProviderConfig<P> | undefined
  implementations?: P | undefined
}): Promise<FetchOutcome> {
  const { globals, routes, configured } = resolveRoutes<FetchProvider>(
    FETCH_PROVIDERS,
    implementations,
    config,
    "fetch",
  )
  signal.throwIfAborted()
  if (!urls.length) throw new RotateConfigError("fetch URLs must not be empty")
  if (offset !== undefined && (!Number.isSafeInteger(offset) || offset < 0))
    throw new RotateConfigError("fetch offset must be a non-negative safe integer")
  if (maxChars !== undefined && (!Number.isSafeInteger(maxChars) || maxChars < 1))
    throw new RotateConfigError("fetch maxChars must be a positive safe integer")
  const attempts: AttemptDiagnostics[] = []
  if (
    configured.includes("native") &&
    urls.length === 1 &&
    (configured.length === 1 || IMAGE_EXT.test(new URL(urls[0]).pathname))
  ) {
    const started = performance.now()
    const nativeAttempt = { provider: "native", keyless: true, urls: [...urls] }
    try {
      const image = await fetchImage(urls[0], signal)
      return {
        type: "image",
        ...image,
        provider: "native",
        attempts: [{ ...nativeAttempt, durationMs: Math.round(performance.now() - started), ok: true }],
      }
    } catch (error) {
      if (signal.aborted) throw error
      attempts.push({
        ...nativeAttempt,
        durationMs: Math.round(performance.now() - started),
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  const cache = globals.cacheWindowSeconds > 0 ? globals.cache : undefined
  const pagesByURL = new Map<string, FetchPage>()
  const errorsByURL = new Map<string, string>()
  const providerByURL = new Map<string, string>()
  const blocked = new Set<string>()
  const usage = new Map<string, ProviderUsage>()
  let pending = [...new Set(urls)]
  let routeTries = 0
  for (const { provider, key, settings, cleanup, attempt } of routes) {
    if (!pending.length || routeTries >= globals.maxAttempts) break
    const formats = attempt.keyless ? (provider.keylessFormats ?? provider.formats) : provider.formats
    if (format === "html" && !formats.includes("html")) continue
    if (cache) {
      const cachedURLs: string[] = []
      const remaining: string[] = []
      for (const url of pending) {
        const page = cache.get(`fetch:v1:${cleanup}:${format}:${url}`) as FetchPage | undefined
        if (page?.content) {
          pagesByURL.set(url, page)
          cachedURLs.push(url)
        } else remaining.push(url)
      }
      if (cachedURLs.length)
        attempts.push({ provider: "cache", keyless: true, urls: cachedURLs, durationMs: 0, ok: true, cached: true })
      pending = remaining
      if (!pending.length) break
    }
    const fallbackFormat = formats[0]
    if (blocked.has(provider.id) || fallbackFormat === undefined) {
      attempts.push({
        ...attempt,
        urls: [...pending],
        durationMs: 0,
        ok: false,
        error: blocked.has(provider.id) ? BLOCKED_ROUTE_ERROR : "skipped: provider supports no usable format",
      })
      continue
    }
    routeTries++
    for (const url of pending) providerByURL.set(url, provider.id)
    const usageRecord = usageEntry(usage, attempt, { pages: 0 })
    const started = performance.now()
    usageRecord.requests++
    try {
      const routePages = await provider.run({
        settings,
        key: key === undefined || typeof key === "string" ? key : await accessToken(key, signal),
        urls: pending as URLList,
        signal,
        format:
          cleanup !== "none" && formats.includes("html")
            ? "html"
            : formats.includes(format)
              ? format
              : format === "markdown" && formats.includes("html")
                ? "html"
                : formats.includes("markdown")
                  ? "markdown"
                  : fallbackFormat,
        globals,
      })
      usageRecord.pages = (usageRecord.pages ?? 0) + routePages.length
      signal.throwIfAborted()
      const convertedPages = await pMap(
        routePages,
        async (page) => {
          if (!page.content) return page
          try {
            if (!page.format) throw new Error(`${provider.id} did not report its content format`)
            return {
              ...page,
              provider: provider.id,
              ...(page.format === format && (page.format !== "html" || cleanup === "none")
                ? {}
                : await convertContent(page.content, page.format, page.finalURL ?? page.url, format, cleanup)),
            }
          } catch (error) {
            if (signal.aborted) throw error
            return {
              ...omit(page, ["content"]),
              provider: provider.id,
              error: error instanceof Error ? error.message : String(error),
            }
          }
        },
        { concurrency: globals.concurrency, signal },
      )
      if (convertedPages.some((page) => page.error && INVALID_REQUEST_STATUSES.has(page.metadata?.httpStatus)))
        blocked.add(provider.id)
      const routePagesByURL = new Map(convertedPages.map((page) => [page.url, page]))
      const next: string[] = []
      for (const url of pending) {
        const page = routePagesByURL.get(url)
        if (page?.content) {
          pagesByURL.set(url, page)
          errorsByURL.delete(url)
          cache?.set(`fetch:v1:${cleanup}:${format}:${url}`, page, { ttl: globals.cacheWindowSeconds * 1000 })
        } else {
          if (page?.error) errorsByURL.set(url, page.error)
          next.push(url)
        }
      }
      attempts.push({ ...attempt, urls: [...pending], durationMs: Math.round(performance.now() - started), ok: true })
      pending = next
    } catch (error) {
      if (signal.aborted || error instanceof RotateConfigError) throw error
      const message = error instanceof Error ? error.message : String(error)
      usageRecord.errors++
      attempts.push({
        ...attempt,
        urls: [...pending],
        durationMs: Math.round(performance.now() - started),
        ok: false,
        error: message,
      })
      if (error instanceof HTTPError && error.invalidRequest) blocked.add(provider.id)
      for (const url of pending) errorsByURL.set(url, message)
    }
  }
  if (offset !== undefined || maxChars !== undefined) {
    const start = offset ?? 0
    const end = start + (maxChars ?? Infinity)
    for (const [url, page] of pagesByURL) {
      if (!page.content) continue
      let totalChars = 0
      let from = 0
      let to = 0
      for (const char of page.content) {
        if (totalChars < start) from += char.length
        if (totalChars < end) to += char.length
        totalChars++
      }
      pagesByURL.set(url, {
        ...page,
        content: page.content.slice(from, to),
        totalChars,
        ...(end < totalChars ? { nextOffset: end } : {}),
      })
    }
  }
  const pages = urls.map((url) => {
    const provider = providerByURL.get(url)
    return (
      pagesByURL.get(url) ?? {
        url,
        error: errorsByURL.get(url) ?? "webfetch failed",
        ...(provider === undefined ? {} : { provider }),
      }
    )
  })
  if (urls.length === 1 && pages[0]?.error) throw Object.assign(new Error(pages[0].error), { attempts })
  return {
    type: "pages",
    pages,
    ...(attempts.length ? { attempts } : {}),
    ...(usage.size ? { usage: [...usage.values()] } : {}),
  }
}
