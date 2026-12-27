import { compact, zip } from "es-toolkit/array"
import { clamp } from "es-toolkit/math"
import { omit } from "es-toolkit/object"
import { z } from "zod"

import { cleanupEngineSchema, globalsSchema, RotateConfigError } from "../shared/config"
import type { OAuthConfig } from "./oauth"
import type {
  AttemptDiagnostics,
  Provider,
  ProviderEntry,
  ProviderKey,
  ProviderShorthand,
  ProviderUsage,
} from "./types"
import { stringValue } from "./utils"

const KEY_TOKEN = /(?:[^\s,;{}]+::)?\{keyring:[^{}]*\}(?=$|[\s,;])|[^\s,;]+/g
const KEYRING_REFERENCE = /^\{keyring:([^:{}]+)(?::([^{}]+))?\}$/

export const BLOCKED_ROUTE_ERROR = "skipped: provider blocked after an invalid-request error"

type RouteAttempt = Pick<AttemptDiagnostics, "provider" | "keyless" | "tier" | "keyIndex">

function parseProviderKeys(value: unknown, label: string) {
  const keys = new Map<
    string,
    Omit<ProviderKey, "key"> & { key: string | ((signal: AbortSignal) => Promise<string>) }
  >()
  let keyless: Omit<ProviderKey, "key"> | undefined
  const items = (Array.isArray(value) ? value : value === undefined ? [] : [value]).flatMap((item) =>
    typeof item === "string"
      ? (item.match(KEY_TOKEN) ?? []).map((token) => {
          const separator = token.startsWith("{keyring:") ? -1 : token.indexOf("::")
          const key = token.slice(separator + 2)
          return separator > 0 && key ? { key, tier: token.slice(0, separator) } : { key: token }
        })
      : [item],
  )
  for (const item of items) {
    if (typeof item !== "object" || item === null)
      throw new RotateConfigError(`${label} provider keys must be strings or { key, tier?, weight? } objects`)
    const { key: rawKey, tier: rawTier, weight } = item as Record<string, unknown>
    const key = stringValue(rawKey)
    if (!key) throw new RotateConfigError(`${label} provider key objects require a non-empty string "key"`)
    const tier = stringValue(rawTier)
    const metadata = {
      ...(tier ? { tier } : {}),
      ...(typeof weight === "number" && Number.isFinite(weight) ? { weight } : {}),
    }
    if (key === "keyless") keyless ??= metadata
    else if (!keys.has(key)) {
      if (!key.startsWith("{keyring:")) {
        keys.set(key, { key, ...metadata })
        continue
      }
      const match = KEYRING_REFERENCE.exec(key)
      const service = match?.[2] === undefined ? "web-rotate-core" : match[1]?.trim()
      const account = (match?.[2] ?? match?.[1])?.trim()
      if (!service || !account) throw new RotateConfigError(`Invalid ${label} keyring placeholder`)
      const read = async (signal: AbortSignal) => {
        signal.throwIfAborted()
        const { AsyncEntry } = await import("@napi-rs/keyring").catch(() => {
          throw new Error("System credential store requires @napi-rs/keyring")
        })
        signal.throwIfAborted()
        let secret: string | null
        try {
          const item = new AsyncEntry(service, account)
          secret = await item.getPassword(signal)
        } catch {
          signal.throwIfAborted()
          throw new Error("Cannot read system credential store")
        }
        if (!secret?.trim()) throw new Error("System credential missing or empty")
        return secret
      }
      keys.set(key, { key: read, ...metadata })
    }
  }
  return { keys: [...keys.values()], keyless }
}

export function resolveRoutes<P extends Provider<unknown>>(
  builtins: readonly P[],
  implementations: readonly P[] | undefined,
  config: { providers?: object | undefined; mix?: boolean | undefined },
  label: string,
) {
  const parsed = globalsSchema.parse(config)
  const globals = { ...parsed, concurrency: clamp(parsed.concurrency, 1, 16) }
  const providers = new Map([...builtins, ...(implementations ?? [])].map((provider) => [provider.id, provider]))
  const slots =
    config.providers ??
    Object.fromEntries([...providers.values()].filter((provider) => !provider.optIn).map(({ id }) => [id, {}]))
  const entries = new Map(
    Object.entries(slots as Record<string, ProviderEntry | ProviderShorthand<unknown>>).map(([id, slot]) => {
      if (!providers.has(id) && /^mcp:.+/.test(id)) {
        const mcp = providers.get("mcp")
        if (mcp) providers.set(id, { ...mcp, id })
      }
      const provider = providers.get(id)
      if (!provider) throw new RotateConfigError(`${label} provider "${id}" is not registered`, "unsupported-provider")
      const entry: ProviderEntry =
        typeof slot === "string" ? { keys: slot } : typeof slot === "function" ? { oauth: slot } : slot
      const { keys, oauth, weight, cleanup, ...settings } = entry
      const mix = label === "websearch" && (settings.mix ?? config.mix) === true
      if (label === "websearch") delete settings.mix
      const parsedCleanup = cleanup === undefined ? undefined : cleanupEngineSchema.safeParse(cleanup)
      if (parsedCleanup?.success === false)
        throw new RotateConfigError(
          `${label} provider "${id}" has an invalid cleanup engine: ${z.prettifyError(parsedCleanup.error)}`,
        )
      const parsedSettings = provider.options?.safeParse(settings)
      if (parsedSettings?.success === false)
        throw new RotateConfigError(
          `invalid settings for ${label} provider "${id}": ${z.prettifyError(parsedSettings.error)}`,
        )
      const parsedKeys = parseProviderKeys(keys, label)
      const credentials: readonly OAuthConfig[] = oauth === undefined ? [] : Array.isArray(oauth) ? oauth : [oauth]
      if (
        oauth !== undefined &&
        (!credentials.length ||
          credentials.some((item) => !item || (typeof item !== "object" && typeof item !== "function")))
      )
        throw new RotateConfigError(`Invalid OAuth credentials for "${id}"`)
      if (parsedKeys.keyless && !provider.keyless)
        throw new RotateConfigError(
          `${label} provider "${id}" supports no keyless routes; remove the "keyless" key entry`,
        )
      const resolvedSettings = (parsedSettings ? parsedSettings.data : settings) as Record<string, unknown>
      return [
        id,
        {
          ...parsedKeys,
          credentials,
          mix,
          settings: resolvedSettings,
          weight: weight ?? provider.weightFor?.(resolvedSettings) ?? provider.weight,
          cleanup: parsedCleanup?.data,
        },
      ] as const
    }),
  )
  const groups = [...providers.values()].flatMap((provider) => {
    const entry = entries.get(provider.id)
    if (!entry) return []
    const keyless =
      provider.keyless &&
      (entry.keyless ||
        (!entry.keys.some(({ key }) => typeof key === "function") &&
          !entry.credentials.length &&
          !(entry.keys.length && (provider.id === "mcp" || provider.id.startsWith("mcp:"))))) &&
      (provider.keylessEnabled?.(entry.settings, globals) ?? true)
        ? [{ key: undefined, keyIndex: undefined, ...entry.keyless }]
        : []
    const keyed = [...entry.keys, ...entry.credentials.map((key) => ({ key, tier: "oauth", weight: undefined }))].map(
      (key, keyIndex) => {
        return { ...key, keyIndex }
      },
    )
    return [
      (globals.prefer === "keyless" ? [...keyless, ...keyed] : [...keyed, ...keyless]).map(
        ({ key, tier, weight, keyIndex }) => {
          return {
            provider,
            key,
            settings: entry.settings,
            mix: entry.mix,
            weight: weight ?? entry.weight,
            cleanup: entry.cleanup ?? globals.cleanup,
            attempt: {
              provider: provider.id,
              keyless: key === undefined,
              ...(tier === undefined ? {} : { tier }),
              ...(keyIndex === undefined ? {} : { keyIndex }),
            },
          }
        },
      ),
    ]
  })
  return {
    globals,
    routes: compact(zip(...groups).flat()).toSorted((a, b) => b.weight - a.weight),
    configured: [...entries.keys()],
  }
}

export function usageEntry(
  usage: Map<string, ProviderUsage>,
  attempt: RouteAttempt,
  counters: { results: number } | { pages: number },
): ProviderUsage {
  const bucket = JSON.stringify([attempt.provider, attempt.keyless, attempt.tier])
  const existing = usage.get(bucket)
  if (existing) return existing
  const entry = { ...omit(attempt, ["keyIndex"]), requests: 0, errors: 0, ...counters }
  usage.set(bucket, entry)
  return entry
}
