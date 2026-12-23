import get from "es-toolkit/compat/get"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey, stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const bocha = {
  id: "bocha" as const,
  weight: 55,
  formats: ["markdown"],
  options: z.strictObject({}),
  run: fetchOne(async ({ key, url, signal }) => {
    const payload = await apiJSON("https://api.bocha.cn/v1/deepseek-fetch", signal, {
      body: { url },
      key: requireKey("bocha", key),
    })
    const title = stringValue(get(payload, "title"))
    return { ...providerResult(stringValue(get(payload, "content")), "markdown"), ...(title ? { title } : {}) }
  }),
} satisfies FetchProvider
