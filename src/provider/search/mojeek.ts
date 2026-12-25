import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, requireKey, stringValue, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const mojeek = {
  id: "mojeek" as const,
  weight: 40,
  run: async ({ settings, key, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://api.mojeek.com/search"), {
      ...settings,
      fmt: "json",
      t: globals.searchResults,
      q: queries[0],
      api_key: requireKey("mojeek", key),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "mojeek" })
    const response = isRecord(payload) && isRecord(payload.response) ? payload.response : {}
    if (response.status !== "OK") throw new Error(stringValue(response.status) ?? "Invalid Mojeek response")
    return searchResponse(
      {},
      firstList(response)
        .filter(isRecord)
        .map(({ desc, ...item }) => ({ ...item, content: desc })),
    )
  },
} satisfies SearchProvider
