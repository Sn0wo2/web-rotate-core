import { checkedResponseText, USER_AGENT } from "../../shared/http"
import type { FetchProvider } from "./types"
import { fetchOne, providerResult } from "./utils"

export const defuddle = {
  id: "defuddle" as const,
  weight: 40,
  keyless: true,
  formats: ["markdown", "html"],
  run: fetchOne(async ({ key, url, signal, format }) => {
    const response = await fetch(`https://defuddle.md/${format === "html" ? "html/" : ""}${url}`, {
      headers: { "User-Agent": USER_AGENT, ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      signal,
      redirect: "error",
    })
    const text = await checkedResponseText(response, "defuddle")
    if (format === "html") return providerResult(text, "html")
    const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
    const title = frontmatter?.[1]?.match(/^title: "(.+)"\r?$/m)?.[1]
    return {
      ...providerResult(frontmatter ? text.slice(frontmatter[0].length).trim() : text, "markdown"),
      ...(title ? { title } : {}),
    }
  }),
} satisfies FetchProvider
