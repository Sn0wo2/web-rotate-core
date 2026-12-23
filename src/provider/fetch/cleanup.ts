import type { CleanupEngine } from "../../shared/config"
import type { FetchFormat } from "./types"

type CleanupResult = { html?: string | undefined; markdown?: string | undefined }

async function parseDocument(html: string, url?: string) {
  const { parseHTML } = await import("linkedom")
  const { document } = parseHTML(html)
  if (url) {
    const baseHref = document.querySelector("base[href]")?.getAttribute("href")
    Object.defineProperties(document, {
      URL: { configurable: true, value: url },
      documentURI: { configurable: true, value: url },
      baseURI: { configurable: true, value: (baseHref && URL.parse(baseHref, url)?.href) || url },
    })
  }
  return document
}

const ENGINES: Record<
  Exclude<CleanupEngine, "none">,
  { package: string; run(html: string, url: string, markdown: boolean): Promise<CleanupResult> }
> = {
  defuddle: {
    package: "defuddle",
    run: async (html, url, markdown) => {
      const { Defuddle } = await import("defuddle/node")
      const result = await Defuddle(await parseDocument(html, url), url, {
        markdown,
        separateMarkdown: markdown,
        useAsync: false,
      })
      return { html: result.content ?? "", markdown: result.contentMarkdown }
    },
  },
  readability: {
    package: "@mozilla/readability",
    run: async (html, url) => {
      const { Readability } = await import("@mozilla/readability")
      return { html: new Readability(await parseDocument(html, url)).parse()?.content ?? "" }
    },
  },
  "article-extractor": {
    package: "@extractus/article-extractor",
    run: async (html, url) => {
      const { extractFromHtml } = await import("@extractus/article-extractor")
      return { html: (await extractFromHtml(html, url))?.content ?? "" }
    },
  },
  mercury: {
    package: "@jocmp/mercury-parser",
    run: async (html, url) => {
      const { default: Mercury } = await import("@jocmp/mercury-parser")
      const result = await Mercury.parse(url, { html })
      return { html: typeof result?.content === "string" ? result.content : "" }
    },
  },
  trafilatura: {
    package: "trafilatura",
    run: async (html, url, markdown) => {
      const { extract } = await import("trafilatura")
      const result = extract(html, {
        url,
        includeLinks: true,
        includeTables: true,
        ...(markdown ? { outputMarkdown: true } : {}),
      })
      return { html: result?.contentHtml ?? "", markdown: result?.contentMarkdown }
    },
  },
  "firecrawl-html": {
    package: "@firecrawl/html-extractor",
    run: async (html, url) => {
      const { extract } = await import("@firecrawl/html-extractor")
      return { markdown: (await extract(html, { url, includeLinks: true, includeTables: true }))?.markdown }
    },
  },
}

async function htmlToMarkdown(html: string, url: string) {
  const [{ default: TurndownService }, { gfm }] = await Promise.all([
    import("turndown"),
    import("@truto/turndown-plugin-gfm"),
  ])
  const document = await parseDocument(html)
  for (const node of document.querySelectorAll("script, style, template")) node.remove()
  for (const node of document.querySelectorAll("a[href], img[src]")) {
    const attribute = node.tagName === "A" ? "href" : "src"
    const value = node.getAttribute(attribute)
    const resolved = value && URL.parse(value, url)
    if (resolved) node.setAttribute(attribute, resolved.href)
  }
  const markdown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" })
    .use(gfm)
    .keep(["table"])
    .turndown(document.documentElement.outerHTML)
  if (!markdown.trim()) throw new Error("no markdown content")
  return markdown
}

export async function convertContent(
  content: string,
  source: FetchFormat,
  url: string,
  format: FetchFormat,
  cleanup: CleanupEngine,
) {
  if (!content.trim()) throw new Error("empty content")
  if (format === "html" && source !== "html") throw new Error(`cannot return original HTML from ${source}`)
  if (source === "text" || (source === "markdown" && format === "markdown")) return { content, format: source }
  if (source === "html" && format === "html" && cleanup === "none") return { content, format }
  let html = source === "markdown" ? (await import("marked")).marked.parse(content, { async: false }) : content
  if (source === "html" && cleanup !== "none") {
    let result: CleanupResult
    try {
      result = await ENGINES[cleanup].run(html, url, format === "markdown")
    } catch (error) {
      const code = (error as { code?: string } | null)?.code
      if (code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND")
        throw new Error(
          `cleanup engine "${cleanup}" requires the "${ENGINES[cleanup].package}" package to be installed`,
          { cause: error },
        )
      throw error
    }
    if (format === "markdown" && result.markdown?.trim()) return { content: result.markdown, format }
    html = result.html || html
    if (format === "html") return { content: html, format }
  }
  if (format === "markdown") return { content: await htmlToMarkdown(html, url), format }
  const { convert } = await import("html-to-text")
  const text = convert(html, {
    wordwrap: false,
    selectors: [
      ...["h1", "h2", "h3", "h4", "h5", "h6"].map((selector) => {
        return { selector, options: { uppercase: false } }
      }),
      { selector: "a", options: { ignoreHref: true } },
      { selector: "img", format: "skip" },
      { selector: "table", format: "dataTable" },
    ],
  })
  if (!text.trim()) throw new Error("no text content")
  return { content: text, format }
}
