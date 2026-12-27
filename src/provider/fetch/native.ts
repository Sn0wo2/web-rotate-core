import { Buffer } from "node:buffer"

import { fileTypeFromBuffer } from "file-type"
import pMap from "p-map"

import { HTTPError, readBodyLimited, TARGET_USER_AGENT, timedSignal, webURL } from "../../shared/http"
import type { FetchPage, FetchProvider } from "./types"
import { errorPage } from "./utils"

const CHARSET_PATTERN = /charset\s*=\s*["']?([^;"'\s]+)/i
const HTML_TAG_PATTERN = /<\/?[a-z][\w:-]*(?:\s[^<>]*?)?>/i
const MAX_IMAGE_BASE64_LENGTH = 5 * 1024 * 1024
const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff",
  "image/x-icon",
  "image/avif",
  "image/heic",
  "image/heif",
])

async function fetchManualRedirects(
  url: string,
  signal: AbortSignal,
  accept: string,
  label: string,
  validationLabel: string,
  maxRedirects: number,
) {
  const requestSignal = timedSignal(signal)
  let currentURL = url
  for (let redirect = 0; ; redirect++) {
    if (!webURL(currentURL)) throw new Error(`${validationLabel}: only credential-free http(s) URLs are supported`)
    const response = await fetch(currentURL, {
      headers: { Accept: accept, "User-Agent": TARGET_USER_AGENT },
      redirect: "manual",
      signal: requestSignal,
    })
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location")
      await response.body?.cancel()
      if (!location) throw new Error(`${label} redirect has no location`)
      if (redirect >= maxRedirects) throw new Error(`${label} exceeded the redirect limit`)
      try {
        currentURL = new URL(location, currentURL).toString()
      } catch (error) {
        throw new Error(`${label} returned an invalid redirect location`, { cause: error })
      }
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw new HTTPError(response.status, `${label} HTTP ${response.status}`)
    }
    const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ?? ""
    return { response, url: currentURL, contentType }
  }
}

export async function fetchImage(url: string, signal: AbortSignal) {
  const {
    response,
    url: finalURL,
    contentType,
  } = await fetchManualRedirects(url, signal, "image/*,*/*;q=0.1", "native image", "web-rotate", 5)
  if (
    !contentType.startsWith("image/") ||
    contentType === "image/svg+xml" ||
    contentType === "image/vnd.fastbidsheet"
  ) {
    await response.body?.cancel()
    throw new Error(`response is not a supported image (content-type "${contentType || "unknown"}")`)
  }
  const body = await readBodyLimited(response, Math.floor((MAX_IMAGE_BASE64_LENGTH * 3) / 4), "native image")
  const mime = (await fileTypeFromBuffer(body))?.mime
  if (!(mime && IMAGE_MIME_TYPES.has(mime))) throw new Error("downloaded content is not a supported image")
  const base64 = Buffer.from(body).toString("base64")
  if (base64.length > MAX_IMAGE_BASE64_LENGTH) throw new Error("image exceeds the 5 MB size limit")
  return { url: finalURL, mime, base64 }
}

export const native = {
  id: "native" as const,
  weight: 0,
  keyless: true,
  formats: ["text", "html", "markdown"],
  run: async ({ urls, signal, globals, format }) =>
    pMap(
      urls,
      async (url): Promise<FetchPage> => {
        try {
          const {
            response,
            url: finalURL,
            contentType,
          } = await fetchManualRedirects(
            url,
            signal,
            format === "markdown"
              ? "text/markdown, text/html;q=0.9, application/xhtml+xml;q=0.9, text/plain;q=0.8, */*;q=0.1"
              : "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
            "local webfetch",
            "webfetch-rotate",
            10,
          )
          if (
            contentType &&
            !contentType.startsWith("text/") &&
            contentType !== "application/javascript" &&
            !contentType.includes("html") &&
            !contentType.includes("xml") &&
            !contentType.includes("json")
          ) {
            await response.body?.cancel()
            throw new Error(`local webfetch unsupported content type ${contentType}`)
          }
          const bytes = await readBodyLimited(response, 10 * 1024 * 1024, "local webfetch")
          let body: string
          try {
            body = new TextDecoder(response.headers.get("content-type")?.match(CHARSET_PATTERN)?.[1] || "utf-8").decode(
              bytes,
            )
          } catch {
            body = new TextDecoder().decode(bytes)
          }
          if (!body.trim()) throw new Error("empty content")
          return {
            url,
            ...(finalURL === url ? {} : { finalURL }),
            provider: "native",
            metadata: { contentType, status: response.status },
            content: body,
            format:
              contentType === "text/markdown"
                ? "markdown"
                : contentType.includes("html") || (!contentType && HTML_TAG_PATTERN.test(body))
                  ? "html"
                  : "text",
          }
        } catch (error) {
          if (signal.aborted) throw error
          return errorPage(url, error)
        }
      },
      { concurrency: globals.concurrency, signal },
    ),
} satisfies FetchProvider
