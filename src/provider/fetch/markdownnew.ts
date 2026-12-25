import { isPlainObject as isRecord } from "es-toolkit/predicate"
import { z } from "zod"

import { apiJSON } from "../../shared/http"
import { stringValue } from "../utils"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

const settingsSchema = z.object({
  method: z.enum(["auto", "ai", "browser"]).optional(),
  retain_images: z.boolean().optional(),
})

export const markdownnew = {
  id: "markdownnew" as const,
  weight: 40,
  keyless: true,
  formats: ["markdown"],
  options: settingsSchema,
  run: fetchOne<z.output<typeof settingsSchema>>(async ({ settings, url, signal }) => {
    const payload = await apiJSON("https://markdown.new/", signal, { body: { ...settings, url } })
    if (!isRecord(payload) || payload.success !== true) throw new Error("markdown.new conversion failed")
    const title = stringValue(payload.title)
    return {
      ...providerResult(payload.content, "markdown"),
      ...(title && title !== "Converted Content" ? { title } : {}),
    }
  }),
} satisfies FetchProvider<z.output<typeof settingsSchema>>
