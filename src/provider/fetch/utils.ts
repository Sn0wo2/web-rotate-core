import { chunk, keyBy } from "es-toolkit/array"
import { isPlainObject as isRecord } from "es-toolkit/predicate"
import pMap from "p-map"

import type { Globals } from "../../shared/config"
import { HTTPError, timedSignal, webURL } from "../../shared/http"
import { firstList, responseMetadata, stringValue } from "../utils"
import type { FetchFormat, FetchPage, FetchProvider } from "./types"

const CONTENT_KEYS = new Set([
  "content",
  "text",
  "html",
  "markdown",
  "raw_content",
  "full_content",
  "fullContent",
  "excerpts",
  "url",
  "title",
  "final_url",
  "finalUrl",
  "finalURL",
])

export function normalizeFetchURL(value: string) {
  const url = webURL(value)
  if (!url) return undefined
  url.hash = ""
  return url.href
}

export function errorPage(url: string, error: unknown): FetchPage {
  return {
    url,
    error: error instanceof Error ? error.message : String(error),
    ...(error instanceof HTTPError ? { metadata: { httpStatus: error.status, retryable: error.retryable } } : {}),
  }
}

export function providerResult(content: unknown, format: FetchFormat, metadata?: Record<string, unknown>) {
  if (typeof content !== "string" || !content.trim()) throw new Error("provider returned empty content")
  return { content, format, ...(metadata ? { metadata } : {}) }
}

export function fetchPages(
  urls: readonly string[],
  payload: unknown,
  content: (item: Record<string, unknown>) => string | undefined,
  format: FetchFormat,
): FetchPage[] {
  const rows = firstList(payload).filter(isRecord)
  const data = new Map<string, Record<string, unknown>>()
  for (const row of rows)
    for (const key of [row.url, row.final_url, row.finalURL, row.finalUrl].map(stringValue))
      if (key && !data.has(key)) data.set(key, row)
  const errors = keyBy(
    (isRecord(payload) ? [payload.errors, payload.failed_results] : [])
      .flatMap((items) => (Array.isArray(items) ? items : []))
      .filter(isRecord),
    (item) => String(item.url),
  )
  return urls.map((url, index) => {
    const item = data.get(url) ?? (data.size ? undefined : rows[index])
    const text = item ? content(item) : undefined
    const metadata = {
      ...responseMetadata(payload),
      ...Object.fromEntries(Object.entries(item ?? errors[url] ?? {}).filter(([key]) => !CONTENT_KEYS.has(key))),
    }
    const extra = Object.keys(metadata).length ? { metadata } : {}
    if (!(item && text))
      return { url, error: stringValue(item?.error) ?? stringValue(errors[url]?.error) ?? "empty content", ...extra }
    const title = stringValue(item.title)
    const finalURL = stringValue(item.final_url) ?? stringValue(item.finalURL) ?? stringValue(item.finalUrl)
    return {
      url,
      content: text,
      format,
      ...(title ? { title } : {}),
      ...(finalURL ? { finalURL } : {}),
      ...extra,
    }
  })
}

export async function fetchBatches(
  urls: readonly string[],
  size: number,
  globals: Globals,
  signal: AbortSignal,
  run: (batch: string[]) => Promise<FetchPage[]>,
): Promise<FetchPage[]> {
  const batches = await pMap(
    chunk(urls, Math.max(1, size)),
    async (batch) => {
      try {
        return await run(batch)
      } catch (error) {
        if (signal.aborted) throw error
        return batch.map((url) => errorPage(url, error))
      }
    },
    { concurrency: globals.concurrency, signal },
  )
  return batches.flat()
}

export function fetchOne<S>(
  run: (input: {
    settings: S
    key: string | undefined
    url: string
    signal: AbortSignal
    format: FetchFormat
    globals: Globals
  }) => Promise<Omit<FetchPage, "url">>,
): FetchProvider<S>["run"] {
  return ({ urls, signal, globals, ...input }) => {
    let stopped = false
    return pMap(
      urls,
      async (url) => {
        if (stopped) return { url, error: "skipped after a non-retryable HTTP error" }
        try {
          return { url, ...(await run({ ...input, url, signal: timedSignal(signal), globals })) }
        } catch (error) {
          if (error instanceof HTTPError && !error.retryable) stopped = true
          return errorPage(url, error)
        }
      },
      { concurrency: globals.concurrency, signal },
    )
  }
}
