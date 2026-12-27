import type { z } from "zod"

import type { CleanupEngine, Globals } from "../shared/config"
import type { OAuthConfig } from "./oauth"

export type URLList = [string, ...string[]]

export type Provider<Settings = Record<string, unknown>> = {
  id: string
  weight: number
  weightFor?(settings: Settings): number | undefined
  keyless?: boolean | undefined
  optIn?: boolean
  keylessEnabled?(settings: Settings, globals: Globals): boolean | undefined
  options?: z.ZodType<Settings> | undefined
}

export type SettingsOf<P> = P extends { run: (input: infer I) => unknown }
  ? I extends { settings: infer S }
    ? S
    : Record<string, unknown>
  : Record<string, unknown>

export type ProviderKey = {
  key: string
  tier?: string | undefined
  weight?: number | undefined
}

export type ProviderEntry<Settings = Record<string, unknown>> = {
  oauth?: OAuthConfig | readonly OAuthConfig[] | undefined
  keys?: string | readonly (string | ProviderKey)[] | undefined
  weight?: number | undefined
  cleanup?: CleanupEngine | undefined
} & Settings

export type ProviderShorthand<Settings> =
  Record<never, never> extends Settings
    ? string | Extract<OAuthConfig, (signal: AbortSignal) => Promise<string>>
    : never

export type AttemptDiagnostics = {
  provider: string
  keyless: boolean
  keyIndex?: number | undefined
  tier?: string | undefined
  queries?: string[] | undefined
  urls?: string[] | undefined
  durationMs: number
  ok: boolean
  error?: string | undefined
  cached?: boolean | undefined
}

export type ProviderUsage = {
  provider: string
  keyless: boolean
  tier?: string | undefined
  requests: number
  results?: number | undefined
  pages?: number | undefined
  errors: number
}
