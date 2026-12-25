# web-rotate-core

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/Sn0wo2/web-rotate-core)

> One Gateway for All WebSearch/WebFetch Providers!

## 语言

[English](README.md)

## 来源小故事

过去, 我们通过搜索引擎寻找信息; 如今, Agent 已经能够自主搜索、浏览网页, 获取外部世界的知识, 但 Agent 不再使用传统搜索引擎

问题也随之而来

不同 `WebSearch / WebFetch` 提供商的搜索质量、Token 消耗、价格和免费额度各不相同

想要充分利用这些，却不得不引入一大堆各种提供商的 `MCP`，实在有些坐牢...

**既然如此，为什么不把它们统一起来呢?**

这就是 **[`web-rotate-core`](https://github.com/Sn0wo2/web-rotate-core)** 想要解决的问题（以下简称 `core`）

**`core`** **是一个库**，你可以依赖它来给你的任意 Node 生态接入

## 生态

当然啦, 如果你想要开箱即用的 `MCP`, 我们也在 `core` 的基础上实现好了 [`web-rotate-mcp`](https://github.com/Sn0wo2/web-rotate-mcp)

如果你恰好用的是 `OpenCode2` 那么, 你可以直接用 [`oc-web-rotate`](https://github.com/Sn0wo2/oc-web-rotate)

## 权重

默认权重参考了 [WebSearch Rank Index](./benchmark/websearch/README.md) 和 [WebFetch Rank Index](./benchmark/webfetch/README.md)。

## 目前 `core` 原生支持的提供商

### WebSearch

- [Perplexity](https://www.perplexity.ai)
- [Exa](https://exa.ai) `Keyless`
- [Octen](https://octen.ai)
- [Parallel](https://parallel.ai) `Keyless`
- [Radius](https://radius.earendil.com)
- [Brave Search](https://brave.com/search/api)
- [You.com](https://you.com) `Keyless`
- [Nimble](https://nimbleway.com)
- [OpenAI](https://openai.com)
- [Firecrawl](https://www.firecrawl.dev) `Keyless`
- [Nous Portal](https://portal.nousresearch.com)
- [TinyFish](https://www.tinyfish.ai)
- [DeepSeek](https://www.deepseek.com)
- [Linkup](https://www.linkup.so)
- [Tavily](https://www.tavily.com) `Keyless`
- [Serper](https://serper.dev)
- [SearXNG](https://docs.searxng.org) `Keyless`
- [Keenable](https://keenable.ai) `Keyless`
- [Zhipu](https://open.bigmodel.cn)
- [Jina](https://jina.ai)
- [Bocha](https://bochaai.com)
- [Apify](https://apify.com)
- [Doubao](https://www.volcengine.com)
- [Grok](https://x.ai)
- [Claude](https://www.anthropic.com)
- [Gemini](https://ai.google.dev)
- [Diffbot](https://www.diffbot.com)
- [Bright Data](https://brightdata.com)
- [ScrapingBee](https://www.scrapingbee.com)
- [HyperBrowser](https://hyperbrowser.ai)
- [Kagi](https://kagi.com/api/docs/openapi/search/search) `kagi`
- [Mojeek](https://docs.mojeek.com/) `mojeek`
- [SearchApi.io](https://www.searchapi.io/docs/google) `searchapi`
- [SerpApi](https://serpapi.com/search-api) `serpapi`
- [Wikipedia](https://www.mediawiki.org/wiki/API:REST_API) `wikipedia` `Keyless` — 需显式配置，`language` 默认 `en`
- [Hacker News](https://hn.algolia.com/api) `hackernews` `Keyless` — 需显式配置，可用 `sort: "date"` 按时间排序
- [Decodo](https://help.decodo.com/docs/web-data-api-scrape-quick-start) `decodo`
- [Epochal](https://docs.epochal.com/docs/get-started/keyless) `epochal` `Keyless` — 仅美国，需显式配置
- [Oxylabs](https://developers.oxylabs.io/products/web-api/search) `oxylabs`
- [Scrapingdog](https://www.scrapingdog.com/documentation/web-search-api/) `scrapingdog`
- [腾讯元宝](https://cloud.tencent.com/document/product/1806/130615) `yuanbao` — 旗舰版密钥可配置 `edition: "flagship"`
- [百度千帆](https://cloud.baidu.com/doc/qianfan/s/2mh4su4uy) `baidu`
- [阿里云 IQS](https://help.aliyun.com/en/document_detail/3029866.html) `iqs`
- [DataForSEO](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) `dataforseo` — 密钥格式为 `login:password`
- [ScrapeGraphAI](https://docs.scrapegraphai.com/api-reference/endpoint/search) `scrapegraphai`
- [ValueSERP](https://docs.trajectdata.com/valueserp/search-api/overview) `valueserp`
- [WebScrapingAPI](https://docs.webscrapingapi.com/google-search-api/google-search-engines/google-search-api) `webscrapingapi`
- [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) `crossref` `Keyless` — 需显式配置
- [Europe PMC](https://europepmc.org/RestfulWebService) `europepmc` `Keyless` — 需显式配置
- [OpenAlex](https://help.openalex.org/api/) `openalex` `Keyless` — 需显式配置
- [Semantic Scholar](https://api.semanticscholar.org/api-docs/) `semanticscholar` `Keyless` — 需显式配置
- [Stack Exchange](https://api.stackexchange.com/docs/advanced-search) `stackexchange` `Keyless` — 需显式配置
- [Scale SERP](https://docs.trajectdata.com/scaleserp/search-api/overview) `scaleserp`
- [ScrapeIt](https://docs.scrapeit.io/products/google-serp-api) `scrapeit`
- [Serply](https://serply.io/docs/resources/google-search) `serply`
- [SerpWow](https://docs.trajectdata.com/serpwow/search-api/getting-started/send-requests) `serpwow`
- [Internet Archive](https://archive.org/help/aboutsearch.htm) `archive` `Keyless` — 需显式配置
- [Wikimedia Commons](https://commons.wikimedia.org/) `commons` `Keyless` — 需显式配置
- [GitHub](https://docs.github.com/en/rest/search/search) `github` `Keyless` — 需显式配置
- [Maven Central](https://central.sonatype.org/search/rest-api-guide/) `maven` `Keyless` — 需显式配置
- [npm](https://www.npmjs.com/) `npm` `Keyless` — 需显式配置
- [Open Library](https://openlibrary.org/dev/docs/api/search) `openlibrary` `Keyless` — 需显式配置
- [Wikidata](https://www.wikidata.org/) `wikidata` `Keyless` — 需显式配置
- Native 内置实现 `Keyless`

### WebFetch

- [ScrapFly](https://scrapfly.io)
- [ScrapingBee](https://www.scrapingbee.com)
- [Firecrawl](https://www.firecrawl.dev) `Keyless`
- [Nous Portal](https://portal.nousresearch.com)
- [Parallel](https://parallel.ai) `Keyless`
- [Radius](https://radius.earendil.com)
- [Apify](https://apify.com)
- [Exa](https://exa.ai) `Keyless`
- [Bright Data](https://brightdata.com)
- [TinyFish](https://www.tinyfish.ai)
- [Tavily](https://www.tavily.com) `Keyless`
- [Nimble](https://nimbleway.com)
- [You.com](https://you.com) `Keyless`
- [Jina](https://jina.ai) `Keyless`
- [Linkup](https://www.linkup.so)
- [Diffbot](https://www.diffbot.com)
- [Keenable](https://keenable.ai) `Keyless`
- [Octen](https://octen.ai)
- [Serper](https://serper.dev)
- [Zhipu](https://open.bigmodel.cn)
- [HyperBrowser](https://hyperbrowser.ai)
- [DeepSeek](https://www.deepseek.com)
- [Bocha](https://bochaai.com)
- [Doubao](https://www.volcengine.com)
- [Claude](https://www.anthropic.com)
- [Gemini](https://ai.google.dev)
- [ScrapingAnt](https://scrapingant.com)
- [Browserless](https://docs.browserless.io/) `browserless`
- [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/) `cloudflare` — 需配置 `accountId` 和 API 令牌
- [Defuddle](https://defuddle.md/docs) `defuddle` `Keyless`
- [markdown.new](https://markdown.new/) `markdownnew` `Keyless`
- [ScraperAPI](https://docs.scraperapi.com/) `scraperapi`
- [Zyte](https://docs.zyte.com/zyte-api/) `zyte`
- [Browserbase](https://docs.browserbase.com/reference/api/fetch-a-page) `browserbase`
- [Context.dev](https://docs.context.dev/) `contextdev`
- [Crawlbase](https://crawlbase.com/docs/crawling-api) `crawlbase`
- [Decodo](https://help.decodo.com/docs/web-data-api-scrape-quick-start) `decodo`
- [Epochal](https://docs.epochal.com/docs/get-started/keyless) `epochal` `Keyless` — 仅美国，需显式配置
- [Oxylabs](https://developers.oxylabs.io/products/web-api/scrape) `oxylabs`
- [Scrape.do](https://scrape.do/documentation/) `scrapedo`
- [Scrapingdog](https://www.scrapingdog.com/documentation/web-scraping-api/) `scrapingdog`
- [String](https://docs.usestring.ai/) `string`
- [ZenRows](https://docs.zenrows.com/) `zenrows`
- [阿里云 IQS](https://help.aliyun.com/zh/document_detail/2983380.html) `iqs`
- [ScrapeGraphAI](https://docs.scrapegraphai.com/api-reference/endpoint/scrape) `scrapegraphai`
- [ScrapeOps](https://scrapeops.io/docs/web-scraping-api/getting-started/api-basics/) `scrapeops`
- [ScrapingFish](https://scrapingfish.com/docs/api-reference) `scrapingfish`
- [WebScrapingAPI](https://docs.webscrapingapi.com/current-api-reference/web-scraping-api) `webscrapingapi`
- [ScrapeIt](https://docs.scrapeit.io/products/web-scraping/output-formats) `scrapeit`
- [Scrapestack](https://docs.apilayer.com/scrapestack/docs/api-features) `scrapestack`
- [ScreenshotOne](https://screenshotone.com/docs/options/) `screenshotone`
- Native 内置实现 `Keyless`

如果现有的这些提供商都没有满足你, 你也可以给 `core` 轻松扩展你自己想要的提供商
