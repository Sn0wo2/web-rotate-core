import pkg from "../../package.json" with { type: "json" }

export const REQUEST_TIMEOUT_MS = 30_000

export const USER_AGENT = `web-rotate-core/${pkg.version}`

export const TARGET_USER_AGENT =
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot"

export const INVALID_REQUEST_STATUSES: ReadonlySet<unknown> = new Set([400, 404, 405, 406, 413, 414, 415, 422])

export class HTTPError extends Error {
  readonly status: number
  readonly retryable: boolean
  readonly invalidRequest: boolean

  constructor(status: number, message: string) {
    super(message)
    this.name = "HTTPError"
    this.status = status
    this.retryable = [408, 425, 429].includes(status) || status >= 500
    this.invalidRequest = INVALID_REQUEST_STATUSES.has(status)
  }
}

export function webURL(value: string) {
  const url = URL.parse(value)
  return url && (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password
    ? url
    : undefined
}

const TRAILING_SLASHES = /\/+$/

export const apiBase = (base: string, path: string) => `${base.replace(TRAILING_SLASHES, "")}${path}`

export const timedSignal = (signal: AbortSignal, timeoutMs = REQUEST_TIMEOUT_MS) =>
  AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])

export async function readBodyLimited(response: Response, maxBytes: number, label: string) {
  const message = `${label} exceeds the ${maxBytes} byte limit`
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel()
    throw new Error(message)
  }
  if (!response.body) return new Uint8Array()
  let total = 0
  return new Uint8Array(
    await new Response(
      response.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            total += chunk.byteLength
            if (total > maxBytes) throw new Error(message)
            controller.enqueue(chunk)
          },
        }),
      ),
    ).arrayBuffer(),
  )
}

export async function checkedResponseText(response: Response, label: string) {
  let body: string
  try {
    body = new TextDecoder().decode(await readBodyLimited(response, response.ok ? 10 * 1024 * 1024 : 64 * 1024, label))
  } catch (error) {
    if (response.ok || (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name))) throw error
    throw Object.assign(
      new HTTPError(
        response.status,
        `${label} HTTP ${response.status}: ${error instanceof Error ? error.message : String(error)}`,
      ),
      { cause: error },
    )
  }
  if (!response.ok) {
    const detail = body.replace(/\s+/g, " ").trim().slice(0, 200)
    throw new HTTPError(response.status, `${label} HTTP ${response.status}${detail ? `: ${detail}` : ""}`)
  }
  return body
}

export async function apiJSON(
  url: string,
  signal: AbortSignal,
  {
    label = url,
    body,
    key,
    headers,
    timeoutMs,
  }: {
    label?: string
    body?: unknown
    key?: string | undefined
    headers?: Record<string, string> | undefined
    timeoutMs?: number
  } = {},
): Promise<unknown> {
  const text = await checkedResponseText(
    await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: timedSignal(signal, timeoutMs),
      redirect: "error",
    }),
    label,
  )
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${label} returned invalid JSON`, { cause: error })
  }
}

export async function sdkRequest<T>(
  signal: AbortSignal,
  run: (signal: AbortSignal) => Promise<T>,
  timeoutMs = REQUEST_TIMEOUT_MS,
) {
  const gate = timedSignal(signal, timeoutMs)
  gate.throwIfAborted()
  try {
    return await new Promise<T>((resolve, reject) => {
      gate.addEventListener(
        "abort",
        () => reject(gate.reason instanceof Error ? gate.reason : new Error("Request aborted", { cause: gate.reason })),
        { once: true },
      )
      run(gate).then(resolve, reject)
    })
  } catch (error) {
    const failure = error as { status?: unknown; statusCode?: unknown } | null
    const status = failure?.status ?? failure?.statusCode
    if (typeof status === "number" && status >= 400)
      throw Object.assign(new HTTPError(status, error instanceof Error ? error.message : String(error)), {
        cause: error,
      })
    throw error
  }
}
