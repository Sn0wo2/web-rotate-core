import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const ollama = {
  id: "ollama" as const,
  weight: 40,
  formats: ["text"],
  run: fetchOne(async ({ key, url, signal }) => {
    const payload = await apiJSON("https://ollama.com/api/web_fetch", signal, {
      key: requireKey("ollama", key),
      body: { url },
    })
    if (!isRecord(payload)) throw new Error("Invalid Ollama response")
    const title = stringValue(payload.title)
    return {
      ...providerResult(payload.content, "text", Array.isArray(payload.links) ? { links: payload.links } : undefined),
      ...(title ? { title } : {}),
    }
  }),
} satisfies FetchProvider
