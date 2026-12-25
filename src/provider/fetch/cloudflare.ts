import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { requireKey } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

const settingsSchema = z.looseObject({ accountId: z.string().trim().min(1).optional() })

export const cloudflare = {
  id: "cloudflare" as const,
  weight: 40,
  formats: ["markdown"],
  options: settingsSchema,
  run: fetchOne<z.output<typeof settingsSchema>>(async ({ settings, key, url, signal }) => {
    const { accountId, ...options } = settings
    if (!accountId) throw new Error("cloudflare requires accountId")
    const payload = await apiJSON(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/browser-run/markdown`,
      signal,
      {
        key: requireKey("cloudflare", key),
        body: { ...options, url },
      },
    )
    if (!isRecord(payload) || payload.success !== true) throw new Error("Cloudflare Browser Run failed")
    return providerResult(payload.result, "markdown")
  }),
} satisfies FetchProvider<z.output<typeof settingsSchema>>
