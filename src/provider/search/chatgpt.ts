import { setTimeout as delay } from "node:timers/promises"

import { z } from "zod"

import { apiJSON, timedSignal, webURL } from "../../shared/http"
import { oauthTokenSource, type DeviceLoginOptions } from "../oauth"
import type { SearchProvider, SearchResult } from "./types"

const issuer = "https://auth.openai.com"
const tokenUrl = `${issuer}/oauth/token`
const deviceSchema = z.object({
  device_auth_id: z.string().min(1),
  user_code: z.string().optional(),
  usercode: z.string().optional(),
  interval: z.coerce.number().int().min(1).max(900).catch(5),
})
const grantSchema = z.object({ authorization_code: z.string().min(1), code_verifier: z.string().min(1) })
const tokenSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive().optional(),
})

export async function loginChatGPT({ signal, onCode, clientId = "app_EMoamEEZ73f0CkXaXp7hrann" }: DeviceLoginOptions) {
  const deadline = timedSignal(signal, 900_000)
  const post = (path: string, body: Record<string, string> | URLSearchParams) =>
    fetch(issuer + path, {
      method: "POST",
      redirect: "error",
      signal: timedSignal(deadline),
      ...(body instanceof URLSearchParams
        ? { body }
        : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    })
  const start = await post("/api/accounts/deviceauth/usercode", { client_id: clientId })
  if (!start.ok) throw new Error(`ChatGPT device authorization HTTP ${start.status}`)
  const device = deviceSchema.parse(await start.json())
  const userCode = device.user_code || device.usercode
  if (!userCode) throw new Error("ChatGPT did not return a device code")
  await onCode({ verificationUrl: `${issuer}/codex/device`, userCode })
  for (;;) {
    await delay(device.interval * 1000, undefined, { signal: deadline })
    const poll = await post("/api/accounts/deviceauth/token", {
      device_auth_id: device.device_auth_id,
      user_code: userCode,
    })
    if (poll.status === 403 || poll.status === 404) {
      await poll.body?.cancel()
      continue
    }
    if (!poll.ok) throw new Error(`ChatGPT device confirmation HTTP ${poll.status}`)
    const grant = grantSchema.parse(await poll.json())
    const exchange = await post(
      "/oauth/token",
      new URLSearchParams({
        grant_type: "authorization_code",
        code: grant.authorization_code,
        code_verifier: grant.code_verifier,
        client_id: clientId,
        redirect_uri: `${issuer}/deviceauth/callback`,
      }),
    )
    if (!exchange.ok) throw new Error(`ChatGPT token exchange HTTP ${exchange.status}`)
    const tokens = tokenSchema.parse(await exchange.json())
    return oauthTokenSource({
      issuer,
      tokenUrl,
      clientId,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + Math.max(0, (tokens.expires_in ?? 3600) - 30) * 1000,
    })
  }
}

const options = z.strictObject({
  model: z.string().trim().min(1).optional(),
  accountId: z.string().trim().min(1).optional(),
  external_web_access: z.boolean().optional(),
})
const reply = z.object({
  output: z.string().nullish(),
  results: z
    .array(
      z.object({
        url: z.string(),
        title: z.string().nullish(),
        snippet: z.string().nullish(),
        ref_id: z.string().nullish(),
      }),
    )
    .nullish(),
})
const blockSeparator = /(?<!-)-{80}\r?\n/
const pageLink = /^(.*) \((https?:\/\/.+)\)$/
const citation = /\ue202([^\ue201]+)\ue201/
const wordLimit = /^\s*\[wordlim:[^\]]*\]\s*/

export const chatgpt = {
  id: "chatgpt" as const,
  optIn: true,
  weight: 74,
  options,
  run: async ({ key, settings, queries, globals, signal }) => {
    if (!key) throw new Error("ChatGPT requires a subscription login")
    let accountId = settings.accountId
    const payload = key.split(".")[1]
    if (!accountId && payload) {
      try {
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<
          string,
          Record<string, unknown>
        >
        const account = claims["https://api.openai.com/auth"]?.chatgpt_account_id
        if (typeof account === "string") accountId = account
      } catch {}
    }
    const data = reply.parse(
      await apiJSON("https://chatgpt.com/backend-api/codex/alpha/search", signal, {
        label: "ChatGPT search",
        key,
        headers: accountId ? { "ChatGPT-Account-Id": accountId } : undefined,
        body: {
          id: crypto.randomUUID(),
          model: settings.model ?? "gpt-5",
          commands: { search_query: [{ q: queries[0] }] },
          settings: { allowed_callers: ["direct"], external_web_access: settings.external_web_access ?? true },
          max_output_tokens: 10_000,
        },
      }),
    )
    const pages = data.results ?? []
    const refs = new Map(pages.map((page) => [page.ref_id, page]))
    const results = new Map<string, SearchResult>()
    for (const block of data.output?.split(blockSeparator) ?? []) {
      const text = block.trim()
      const split = text.indexOf("\n")
      const link = pageLink.exec((split < 0 ? text : text.slice(0, split)).trim())
      const rest = split < 0 ? "" : text.slice(split + 1)
      const mark = citation.exec(rest)
      const page = mark ? refs.get(mark[1]) : undefined
      const url = page?.url || link?.[2]
      if (!url || !webURL(url)) continue
      const content = (mark ? rest.slice(mark.index + mark[0].length) : rest).replace(wordLimit, "").trim()
      results.set(url, { url, title: page?.title || link?.[1] || url, content: content || page?.snippet || "" })
      if (results.size >= globals.searchResults) break
    }
    for (const page of pages) {
      if (results.size >= globals.searchResults) break
      if (!results.has(page.url) && webURL(page.url))
        results.set(page.url, { url: page.url, title: page.title || page.url, content: page.snippet || "" })
    }
    if (!results.size) throw new Error("ChatGPT search returned no pages")
    return { results: [...results.values()] }
  },
} satisfies SearchProvider<z.infer<typeof options>>
