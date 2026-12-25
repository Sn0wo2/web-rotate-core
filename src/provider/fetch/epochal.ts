import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const epochal = {
  id: "epochal" as const,
  weight: 40,
  keyless: true,
  optIn: true,
  formats: ["markdown"],
  run: fetchOne(async ({ settings, key, url, signal }) => {
    const { max_characters, ...options } = settings
    const payload = await apiJSON("https://api.epochal.com/v1/fetch", signal, {
      headers: { "x-api-key": key ?? "keyless" },
      body: {
        ...options,
        url,
        max_characters: !key && typeof max_characters === "number" ? Math.min(max_characters, 100_000) : max_characters,
      },
    })
    if (!isRecord(payload)) throw new Error("Invalid Epochal fetch response")
    if (payload.status === "error")
      throw new Error(
        stringValue(isRecord(payload.page_error) ? payload.page_error.message : payload.page_error) ??
          "Epochal page read failed",
      )
    const title = stringValue(payload.title)
    return { ...providerResult(payload.content, "markdown"), ...(title ? { title } : {}) }
  }),
} satisfies FetchProvider
