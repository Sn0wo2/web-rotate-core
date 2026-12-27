import { setTimeout as delay } from "node:timers/promises"

import { z } from "zod"

import { REQUEST_TIMEOUT_MS, timedSignal } from "../shared/http"
import { oauthTokenSource, type DeviceLoginOptions } from "./oauth"

const version = "1.52.0"
export const kimiCodeHeaders = {
  "User-Agent": `KimiCLI/${version}`,
  "X-Msh-Platform": "kimi_cli",
  "X-Msh-Version": version,
  "X-Msh-Device-Name": "web-rotate-core",
  "X-Msh-Device-Model": process.arch,
  "X-Msh-Os-Version": process.platform,
  "X-Msh-Device-Id": crypto.randomUUID().replaceAll("-", ""),
}

const verificationURL = z.url({ protocol: /^https$/ })
const deviceSchema = z.object({
  user_code: z.string().min(1),
  device_code: z.string().min(1),
  verification_uri: verificationURL.optional(),
  verification_uri_complete: verificationURL.optional(),
  expires_in: z.number().positive().default(600),
  interval: z.number().positive().default(5),
})
const tokensSchema = z.object({
  access_token: z.string().trim().min(1),
  refresh_token: z.string().min(1).optional(),
  expires_in: z.number().positive(),
  token_type: z
    .string()
    .regex(/^bearer$/i)
    .optional(),
})

export async function loginKimiCode({
  onCode,
  signal,
  clientId = "17e5f671-d194-4dfb-9706-5516cb48c098",
}: DeviceLoginOptions) {
  const request = async (
    path: "device_authorization" | "token",
    params: Record<string, string>,
    gate?: AbortSignal,
  ) => {
    gate?.throwIfAborted()
    const response = await fetch(`https://auth.kimi.com/api/oauth/${path}`, {
      method: "POST",
      headers: kimiCodeHeaders,
      body: new URLSearchParams({ client_id: clientId, ...params }),
      signal: gate ? timedSignal(gate) : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "error",
    })
    const data: unknown = await response.json()
    const error = z.object({ error: z.string() }).safeParse(data)
    if (error.success && params.device_code) {
      const reason = error.data.error
      if (reason === "authorization_pending" || reason === "slow_down") return reason
      if (reason === "access_denied" || reason === "expired_token") throw new Error(`Kimi Code OAuth ${reason}`)
    }
    if (!response.ok || error.success) throw new Error(`Kimi Code OAuth ${path} failed (HTTP ${response.status})`)
    return data
  }

  const device = deviceSchema.safeParse(await request("device_authorization", {}, signal))
  if (!device.success) throw new Error("Invalid Kimi Code device authorization")
  const { verification_uri_complete, verification_uri, user_code, device_code, expires_in } = device.data
  const verificationUrl = verification_uri_complete ?? verification_uri
  if (!verificationUrl) throw new Error("Missing Kimi Code verification URL")
  const gate = timedSignal(signal, expires_in * 1000)
  await onCode({ verificationUrl, userCode: user_code })
  let interval = device.data.interval * 1000
  for (;;) {
    await delay(interval, undefined, { signal: gate })
    const result = await request(
      "token",
      { grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code },
      gate,
    )
    if (result === "authorization_pending") continue
    if (result === "slow_down") {
      interval += 5000
      continue
    }
    const tokens = tokensSchema.safeParse(result)
    if (!tokens.success || !tokens.data.refresh_token) throw new Error("Invalid Kimi Code token response")
    const ttl = tokens.data.expires_in * 1000
    return oauthTokenSource(
      {
        accessToken: tokens.data.access_token,
        refreshToken: tokens.data.refresh_token,
        expiresAt: Date.now() + ttl - Math.min(5000, ttl / 10),
      },
      async (refreshToken) => {
        const next = tokensSchema.safeParse(
          await request("token", { grant_type: "refresh_token", refresh_token: refreshToken }),
        )
        if (!next.success) throw new Error("Invalid Kimi Code token response")
        return next.data
      },
    )
  }
}
