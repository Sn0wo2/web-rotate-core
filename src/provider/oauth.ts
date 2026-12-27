import { isEqual } from "es-toolkit/predicate"
import { z } from "zod"

import { RotateConfigError } from "../shared/config"
import { REQUEST_TIMEOUT_MS } from "../shared/http"

const oauthSchema = z.strictObject({
  accessToken: z.string().trim().min(1).optional(),
  expiresAt: z.number().positive().optional(),
  issuer: z.url({ protocol: /^https$/ }).optional(),
  tokenUrl: z.url({ protocol: /^https$/ }).optional(),
  clientId: z.string().min(1).optional(),
  clientSecret: z.string().min(1).optional(),
  clientAuth: z.enum(["client_secret_basic", "client_secret_post", "none"]).optional(),
  refreshToken: z.string().min(1).optional(),
  scope: z.string().optional(),
  resource: z.string().optional(),
  audience: z.string().optional(),
})

export type DeviceLoginOptions = {
  signal: AbortSignal
  onCode: (code: { verificationUrl: string; userCode: string }) => void | Promise<void>
  clientId?: string
}

export type OAuthConfig = z.input<typeof oauthSchema> | ((signal: AbortSignal) => Promise<string>)

type OAuthOptions = z.output<typeof oauthSchema>
type TokenSource = (signal: AbortSignal) => Promise<string>

const sessions = new WeakMap<object, { options: OAuthOptions; read: TokenSource }>()

export async function accessToken(config: OAuthConfig, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted()
  if (typeof config === "function") {
    const token = (await config(signal)).trim()
    if (!token) throw new Error("OAuth callback returned an empty access token")
    return token
  }
  const parsed = oauthSchema.safeParse(config)
  if (!parsed.success) throw new RotateConfigError("Invalid OAuth configuration")
  const options = parsed.data
  if (options.accessToken && (options.expiresAt ?? Infinity) > Date.now()) return options.accessToken
  let session = sessions.get(config)
  if (!session || !isEqual(session.options, options)) {
    session = { options, read: oauthTokenSource(options) }
    sessions.set(config, session)
  }
  return session.read(signal)
}

export function oauthTokenSource(
  options: OAuthOptions,
  renew?: (
    refreshToken: string,
  ) => Promise<{ access_token: string; refresh_token?: string | undefined; expires_in: number }>,
): TokenSource {
  let { accessToken: token, expiresAt = Infinity, refreshToken } = options
  let pending: Promise<string> | undefined
  const exchange = async () => {
    if (renew && refreshToken) return renew(refreshToken)
    const { issuer, tokenUrl, clientId, clientSecret, clientAuth, scope, resource, audience } = options
    if (options.accessToken && !(options.refreshToken || clientSecret)) throw new Error("OAuth access token expired")
    if (
      !issuer ||
      !clientId ||
      (!options.refreshToken && (!clientSecret || clientAuth === "none")) ||
      (clientAuth && clientAuth !== "none" && !clientSecret)
    )
      throw new RotateConfigError(
        "OAuth requires a valid accessToken or issuer, clientId and refreshToken or clientSecret",
      )
    const oauth = await import("oauth4webapi")
    const request = { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
    const server = tokenUrl
      ? { issuer, token_endpoint: tokenUrl }
      : await oauth.processDiscoveryResponse(new URL(issuer), await oauth.discoveryRequest(new URL(issuer), request))
    const client = { client_id: clientId }
    const auth =
      !clientSecret || clientAuth === "none"
        ? oauth.None()
        : clientAuth === "client_secret_post"
          ? oauth.ClientSecretPost(clientSecret)
          : oauth.ClientSecretBasic(clientSecret)
    const parameters = { ...(scope && { scope }), ...(resource && { resource }), ...(audience && { audience }) }
    const tokens = refreshToken
      ? await oauth.processRefreshTokenResponse(
          server,
          client,
          await oauth.refreshTokenGrantRequest(server, client, auth, refreshToken, {
            ...request,
            additionalParameters: parameters,
          }),
        )
      : await oauth.processClientCredentialsResponse(
          server,
          client,
          await oauth.clientCredentialsGrantRequest(server, client, auth, parameters, request),
        )
    if (tokens.token_type !== "bearer") throw new Error("OAuth requires a Bearer token")
    return tokens
  }
  return async (signal) => {
    signal.throwIfAborted()
    if (token && expiresAt > Date.now()) return token
    pending ??= exchange()
      .then((tokens) => {
        refreshToken = tokens.refresh_token ?? refreshToken
        token = tokens.access_token
        const ttl = (tokens.expires_in ?? 0) * 1000
        expiresAt = Date.now() + ttl - Math.min(5000, ttl / 10)
        return token
      })
      .finally(() => {
        pending = undefined
      })
    const refresh = pending
    return new Promise<string>((resolve, reject) => {
      const abort = () =>
        reject(signal.reason instanceof Error ? signal.reason : new DOMException("Aborted", "AbortError"))
      signal.addEventListener("abort", abort, { once: true })
      void refresh.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort))
    })
  }
}
