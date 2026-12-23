import get from "es-toolkit/compat/get"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const deepseek = {
  id: "deepseek" as const,
  weight: 55,
  formats: ["markdown"],
  options: z.strictObject({}),
  run: fetchOne(async ({ key, url, signal }) => {
    const payload = await apiJSON("https://api.deepseek.com/v1/tools/fetch", signal, {
      body: { url },
      key: requireKey("deepseek", key),
    })
    const title = stringValue(get(payload, "title"))
    return { ...providerResult(stringValue(get(payload, "content")), "markdown"), ...(title ? { title } : {}) }
  }),
} satisfies FetchProvider
