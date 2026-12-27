import { Buffer } from "node:buffer"

import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { checkedResponseText, timedSignal } from "../shared/http"

export function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() || undefined : undefined
}

export function requireKey(provider: string, key: string | undefined) {
  if (!key) throw new Error(`${provider} API key is not configured`)
  return key
}

export function firstList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (!isRecord(payload)) return []
  return (
    [
      payload.results,
      payload.data,
      payload.web,
      payload.organic,
      payload.search_results,
      payload.objects,
      payload.news,
      payload.pages,
      payload.hits,
      payload.items,
      payload.entries,
    ].find(Array.isArray) ?? []
  )
}

export function responseMetadata(payload: unknown): Record<string, unknown> | undefined {
  if (!isRecord(payload)) return undefined
  const entries = Object.entries(payload).filter(
    ([key, value]) =>
      value != null &&
      key !== "answer" &&
      (["meta", "usage", "warnings", "images", "citations"].includes(key) ||
        typeof value !== "object" ||
        (Array.isArray(value) ? value : Object.values(value)).every(
          (item) => item == null || typeof item !== "object",
        )),
  )
  return entries.length ? Object.fromEntries(entries) : undefined
}

export function urlParams(endpoint: URL, options: Record<string, unknown>) {
  for (const [name, value] of Object.entries(options)) {
    if (value == null) continue
    if (Array.isArray(value)) for (const item of value) endpoint.searchParams.append(name, String(item))
    else {
      const text =
        typeof value === "string"
          ? value
          : typeof value === "number" || typeof value === "boolean" || typeof value === "bigint"
            ? value.toString()
            : (JSON.stringify(value) ?? "")
      endpoint.searchParams.set(name, text)
    }
  }
  return endpoint
}

export async function scrapingbeeRequest(
  path: string,
  params: Record<string, unknown>,
  key: string | undefined,
  signal: AbortSignal,
  headers: Record<string, string>,
) {
  const endpoint = new URL(path, "https://app.scrapingbee.com")
  for (const [name, value] of Object.entries(params)) {
    if (
      value == null ||
      (typeof value !== "number" &&
        typeof value !== "boolean" &&
        (typeof value === "object" ? Object.keys(value).length === 0 : !value))
    )
      continue
    if (["extract_rules", "js_scenario", "ai_extract_rules"].includes(name) && typeof value !== "string") {
      endpoint.searchParams.set(name, JSON.stringify(value))
    } else if (Array.isArray(value)) {
      for (const item of value) if (item != null) endpoint.searchParams.append(`${name}[]`, String(item))
    } else if (name === "js_snippet" && typeof value === "string") {
      endpoint.searchParams.set(name, Buffer.from(value).toString("base64"))
    } else {
      const text =
        typeof value === "string"
          ? value
          : typeof value === "number" || typeof value === "boolean" || typeof value === "bigint"
            ? value.toString()
            : (JSON.stringify(value) ?? "")
      endpoint.searchParams.set(name, text)
    }
  }
  const response = await fetch(endpoint, {
    headers: { ...headers, Authorization: `Bearer ${requireKey("scrapingbee", key)}` },
    signal: timedSignal(signal),
    redirect: "error",
  })
  return {
    body: await checkedResponseText(response, "scrapingbee"),
    metadata: Object.fromEntries([...response.headers].filter(([name]) => name.startsWith("spb-"))),
  }
}
