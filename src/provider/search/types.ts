import type { Globals } from "../../shared/config"
import type {
  AttemptDiagnostics,
  Provider,
  ProviderEntry,
  ProviderShorthand,
  ProviderUsage,
  SettingsOf,
  URLList,
} from "../types"

export type SearchResult = {
  url: string
  title?: string
  content?: string
  snippets?: string[]
  published?: number
  updated?: number
  provider?: string
  queries?: string[]
  metadata?: Record<string, unknown>
}

export type SearchResponse = {
  results: SearchResult[]
  answer?: string
  citations?: { url: string; title?: string; start?: number; end?: number }[]
  metadata?: Record<string, unknown>
}

export type SearchOutcome = {
  results: SearchResult[]
  responses: (Omit<SearchResponse, "results"> & {
    provider: string
    queries: string[]
  })[]
  attempts?: AttemptDiagnostics[]
  usage?: ProviderUsage[]
  errors?: { query: string; error: string; provider: string }[]
}

export type SearchProvider<Settings = Record<string, unknown>> = Provider<Settings> & {
  batchSize?: number | undefined
  run(input: {
    settings: Settings
    key: string | undefined
    queries: URLList
    signal: AbortSignal
    globals: Globals
  }): Promise<SearchResponse>
}

export type SearchProviderConfigBase<P extends readonly SearchProvider[]> = {
  [K in P[number]["id"] as K extends "mcp" ? K | `mcp:${string}` : K]?:
    | (ProviderEntry<SettingsOf<Extract<P[number], { id: K }>>> & { mix?: boolean | undefined })
    | ProviderShorthand<SettingsOf<Extract<P[number], { id: K }>>>
}
