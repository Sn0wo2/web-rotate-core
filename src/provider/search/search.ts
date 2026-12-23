import { chunk, uniq } from "es-toolkit/array"
import { clamp } from "es-toolkit/math"
import { pick } from "es-toolkit/object"
import type { LRUCache } from "lru-cache"
import pMap from "p-map"

import { RotateConfigError } from "../../shared/config"
import { HTTPError, timedSignal } from "../../shared/http"
import { BLOCKED_ROUTE_ERROR, resolveRoutes, usageEntry } from "../rotation"
import type { AttemptDiagnostics, ProviderUsage, URLList } from "../types"
import { SEARCH_PROVIDERS } from "./index"
import type { SearchOutcome, SearchProvider, SearchProviderConfigBase, SearchResult } from "./types"

const PROVIDER_RESULT_KEYS = ["provider", "queries", "published", "updated", "metadata"] as const

export type SearchProviderConfig<P extends readonly SearchProvider[] = []> = {
  cache?: LRUCache<string, NonNullable<unknown>> | undefined
  cacheWindowSeconds?: number | undefined
  providers?: (SearchProviderConfigBase<typeof SEARCH_PROVIDERS> & SearchProviderConfigBase<NoInfer<P>>) | undefined
  prefer?: "keyed" | "keyless" | undefined
  concurrency?: number | undefined
  maxAttempts?: number | undefined
  searchResults?: number | undefined
}

export type DefaultSearchProviderConfig = SearchProviderConfig

export const DEFAULT_SEARCH_PROVIDER_CONFIG: DefaultSearchProviderConfig = {}

function mergeResult(existing: SearchResult | undefined, incoming: SearchResult): SearchResult {
  if (!existing) return incoming
  const snippets = uniq([
    ...(existing.snippets ?? []),
    ...(incoming.snippets ?? []),
    ...(existing.content && incoming.content && incoming.content !== existing.content ? [incoming.content] : []),
  ])
  const prior = existing.metadata?.providerResults
  return {
    ...incoming,
    ...existing,
    ...(existing.title || !incoming.title ? {} : { title: incoming.title }),
    ...(existing.content || !incoming.content ? {} : { content: incoming.content }),
    ...(snippets.length ? { snippets } : {}),
    queries: uniq([...(existing.queries ?? []), ...(incoming.queries ?? [])]),
    metadata: {
      ...existing.metadata,
      providerResults: [
        ...(Array.isArray(prior) ? prior : [pick(existing, PROVIDER_RESULT_KEYS)]),
        pick(incoming, PROVIDER_RESULT_KEYS),
      ],
    },
  }
}

export async function searchWeb<P extends readonly SearchProvider[] = []>({
  queries,
  signal,
  config = {},
  implementations,
}: {
  queries: URLList
  signal: AbortSignal
  config?: SearchProviderConfig<P> | undefined
  implementations?: P | undefined
}): Promise<SearchOutcome> {
  const { globals, routes } = resolveRoutes<SearchProvider>(SEARCH_PROVIDERS, implementations, config, "websearch")
  signal.throwIfAborted()
  if (!queries.length || queries.some((query) => !query.trim()))
    throw new RotateConfigError("search queries must not be empty")
  const uniqueQueries = uniq(queries.map((query) => query.trim()))
  const maxResults = clamp(globals.searchResults, 1, 100)
  const cache = globals.cacheWindowSeconds > 0 ? globals.cache : undefined
  const pending = new Set(uniqueQueries)
  const blocked = new Map<string, Error>()
  const errors = new Map<string, { error: string; provider: string }>()
  const results = new Map<string, SearchResult>()
  const responses: SearchOutcome["responses"] = []
  const attempts: AttemptDiagnostics[] = []
  const usage = new Map<string, ProviderUsage>()
  const absorb = (item: SearchResult) => results.set(item.url, mergeResult(results.get(item.url), item))
  const cachedQueries: string[] = []
  for (const query of uniqueQueries) {
    const cached = cache?.get(`search:v1:${maxResults}:${query}`) as SearchResult[] | undefined
    if (!cached) continue
    pending.delete(query)
    cachedQueries.push(query)
    for (const item of cached) absorb(item)
  }
  if (cachedQueries.length)
    attempts.push({ provider: "cache", keyless: true, queries: cachedQueries, durationMs: 0, ok: true, cached: true })
  let routeTries = 0
  for (const { provider, key, settings, attempt } of routes) {
    if (!pending.size || routeTries >= globals.maxAttempts) break
    if (blocked.has(provider.id)) {
      attempts.push({ ...attempt, queries: [...pending], durationMs: 0, ok: false, error: BLOCKED_ROUTE_ERROR })
      continue
    }
    routeTries++
    const outcomes = await pMap(
      chunk([...pending], Math.min(pending.size, provider.batchSize ?? 1)),
      async (group) => {
        signal.throwIfAborted()
        const previousError = blocked.get(provider.id)
        if (previousError) return { group, error: previousError.message, durationMs: 0, skipped: true }
        const started = performance.now()
        try {
          const response = await provider.run({
            settings,
            key,
            queries: group as URLList,
            signal: timedSignal(signal),
            globals: {
              ...globals,
              searchResults: Math.max(1, Math.ceil(maxResults / uniqueQueries.length)) * group.length,
            },
          })
          return { group, response, durationMs: Math.round(performance.now() - started) }
        } catch (error) {
          if (signal.aborted || error instanceof RotateConfigError) throw error
          if (error instanceof HTTPError && error.invalidRequest) blocked.set(provider.id, error)
          return {
            group,
            error: error instanceof Error ? error.message : String(error),
            durationMs: Math.round(performance.now() - started),
          }
        }
      },
      { concurrency: globals.concurrency, signal },
    )
    signal.throwIfAborted()
    const usageRecord = usageEntry(usage, attempt, { results: 0 })
    for (const { group, durationMs, response, error = "search provider failed", skipped } of outcomes) {
      if (!skipped) usageRecord.requests++
      if (!response) {
        if (!skipped) usageRecord.errors++
        attempts.push({
          ...attempt,
          queries: group,
          durationMs,
          ok: false,
          error: skipped ? BLOCKED_ROUTE_ERROR : error,
        })
        for (const query of group) errors.set(query, { error, provider: provider.id })
        continue
      }
      attempts.push({ ...attempt, queries: group, durationMs, ok: true })
      const { results: items, ...rest } = response
      usageRecord.results = (usageRecord.results ?? 0) + items.length
      responses.push({ ...rest, provider: provider.id, queries: group })
      for (const query of group) {
        pending.delete(query)
        errors.delete(query)
      }
      const attributed = items.map((item) => {
        return { ...item, provider: item.provider ?? provider.id, queries: item.queries ?? group }
      })
      for (const item of attributed) absorb(item)
      if (cache)
        for (const query of group) {
          const cached = attributed.filter((item) => item.queries.includes(query))
          if (cached.length || !(rest.answer || rest.citations?.length))
            cache.set(`search:v1:${maxResults}:${query}`, cached, { ttl: globals.cacheWindowSeconds * 1000 })
        }
    }
  }
  if (pending.size === uniqueQueries.length)
    throw Object.assign(
      new Error(
        `all ${routeTries} attempt(s) failed. Last error: ${[...errors.values()].at(-1)?.error ?? "no usable provider route"}`,
      ),
      { attempts },
    )
  return {
    results: [...results.values()].slice(0, maxResults),
    responses,
    ...(attempts.length ? { attempts } : {}),
    ...(usage.size ? { usage: [...usage.values()] } : {}),
    ...(errors.size
      ? {
          errors: [...errors].map(([query, failure]) => {
            return { query, ...failure }
          }),
        }
      : {}),
  }
}
