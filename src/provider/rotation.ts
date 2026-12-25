import { compact, zip } from "es-toolkit/array"
import { clamp } from "es-toolkit/math"
import { omit } from "es-toolkit/object"
import { z } from "zod"

import { cleanupEngineSchema, globalsSchema, RotateConfigError } from "../shared/config"
import type { AttemptDiagnostics, Provider, ProviderEntry, ProviderKey, ProviderUsage } from "./types"
import { stringValue } from "./utils"

const STRING_LIST_SEPARATOR = /[\s,;]+/

export const BLOCKED_ROUTE_ERROR = "skipped: provider blocked after an invalid-request error"

type RouteAttempt = Pick<AttemptDiagnostics, "provider" | "keyless" | "tier" | "keyIndex">

function parseProviderKeys(value: unknown, label: string) {
  const keys = new Map<string, ProviderKey>()
  let keyless: Omit<ProviderKey, "key"> | undefined
  const items = (Array.isArray(value) ? value : value === undefined ? [] : [value]).flatMap((item) =>
    typeof item === "string"
      ? item
          .split(STRING_LIST_SEPARATOR)
          .filter(Boolean)
          .map((token) => {
            const separator = token.indexOf("::")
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
    else if (!keys.has(key)) keys.set(key, { key, ...metadata })
  }
  return { keys: [...keys.values()], keyless }
}

export function resolveRoutes<P extends Provider<unknown>>(
  builtins: readonly P[],
  implementations: readonly P[] | undefined,
  config: { providers?: object | undefined },
  label: string,
) {
  const parsed = globalsSchema.parse(config)
  const globals = { ...parsed, concurrency: clamp(parsed.concurrency, 1, 16) }
  const providers = new Map([...builtins, ...(implementations ?? [])].map((provider) => [provider.id, provider]))
  const slots =
    config.providers ??
    Object.fromEntries([...providers.values()].filter((provider) => !provider.optIn).map(({ id }) => [id, {}]))
  const entries = new Map(
    Object.entries(slots as Record<string, ProviderEntry>).map(([id, entry]) => {
      const provider = providers.get(id)
      if (!provider) throw new RotateConfigError(`${label} provider "${id}" is not registered`, "unsupported-provider")
      const { keys, weight, cleanup, ...settings } = entry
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
      if (parsedKeys.keyless && !provider.keyless)
        throw new RotateConfigError(
          `${label} provider "${id}" supports no keyless routes; remove the "keyless" key entry`,
        )
      const resolvedSettings = (parsedSettings ? parsedSettings.data : settings) as Record<string, unknown>
      return [
        id,
        {
          ...parsedKeys,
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
      provider.keyless && (provider.keylessEnabled?.(entry.settings, globals) ?? true)
        ? [{ key: undefined, keyIndex: undefined, ...entry.keyless }]
        : []
    const keyed = entry.keys.map((key, keyIndex) => {
      return { ...key, keyIndex }
    })
    return [
      (globals.prefer === "keyless" ? [...keyless, ...keyed] : [...keyed, ...keyless]).map(
        ({ key, tier, weight, keyIndex }) => {
          return {
            provider,
            key,
            settings: entry.settings,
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
