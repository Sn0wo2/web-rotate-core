# web-rotate-core

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/Sn0wo2/web-rotate-core)

> One Gateway for All WebSearch/WebFetch Providers!

## i18n

[简体中文](README-zh-CN.md)

## A Short Story Behind It

In the past, we used search engines to find information. Today, Agents can search and browse the web on their own to learn about the outside world, but Agents no longer use traditional search engines.

That brings its own problems.

Different `WebSearch / WebFetch` providers vary in search quality, token consumption, pricing, and free quotas.

Making the most of them means bringing in a whole bunch of different providers' `MCP`s, which is quite a pain...

**So why not bring them all together?**

That's the problem **[`web-rotate-core`](https://github.com/Sn0wo2/web-rotate-core)** aims to solve (hereafter, `core`).

**`core` is a library** that you can depend on to integrate these providers into any Node.js ecosystem project.

## Ecosystem

If you want an out-of-the-box `MCP`, we've also built [`web-rotate-mcp`](https://github.com/Sn0wo2/web-rotate-mcp) on top of `core`.

If you happen to use `OpenCode2`, you can use [`oc-web-rotate`](https://github.com/Sn0wo2/oc-web-rotate) directly.

## Weights

The default weights are based on the [WebSearch Rank Index](./benchmark/websearch/README.md) and [WebFetch Rank Index](./benchmark/webfetch/README.md).

## Providers Currently Supported Natively by `core`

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
- [Wikipedia](https://www.mediawiki.org/wiki/API:REST_API) `wikipedia` `Keyless` — opt in through `providers`, `language` defaults to `en`
- [Hacker News](https://hn.algolia.com/api) `hackernews` `Keyless` — opt in through `providers`, use `sort: "date"` for newest first
- [Decodo](https://help.decodo.com/docs/web-data-api-scrape-quick-start) `decodo`
- [Epochal](https://docs.epochal.com/docs/get-started/keyless) `epochal` `Keyless` — US only, opt in through `providers`
- [Oxylabs](https://developers.oxylabs.io/products/web-api/search) `oxylabs`
- [Scrapingdog](https://www.scrapingdog.com/documentation/web-search-api/) `scrapingdog`
- [Tencent Yuanbao](https://cloud.tencent.com/document/product/1806/130615) `yuanbao` — for flagship keys set `edition: "flagship"`
- [Baidu Qianfan](https://cloud.baidu.com/doc/qianfan/s/2mh4su4uy) `baidu`
- [Alibaba Cloud IQS](https://help.aliyun.com/en/document_detail/3029866.html) `iqs`
- [DataForSEO](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) `dataforseo` — use `login:password`
- [ScrapeGraphAI](https://docs.scrapegraphai.com/api-reference/endpoint/search) `scrapegraphai`
- [ValueSERP](https://docs.trajectdata.com/valueserp/search-api/overview) `valueserp`
- [WebScrapingAPI](https://docs.webscrapingapi.com/google-search-api/google-search-engines/google-search-api) `webscrapingapi`
- [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) `crossref` `Keyless` — opt in through `providers`
- [Europe PMC](https://europepmc.org/RestfulWebService) `europepmc` `Keyless` — opt in through `providers`
- [OpenAlex](https://help.openalex.org/api/) `openalex` `Keyless` — opt in through `providers`
- [Semantic Scholar](https://api.semanticscholar.org/api-docs/) `semanticscholar` `Keyless` — opt in through `providers`
- [Stack Exchange](https://api.stackexchange.com/docs/advanced-search) `stackexchange` `Keyless` — opt in through `providers`
- [Scale SERP](https://docs.trajectdata.com/scaleserp/search-api/overview) `scaleserp`
- [ScrapeIt](https://docs.scrapeit.io/products/google-serp-api) `scrapeit`
- [Serply](https://serply.io/docs/resources/google-search) `serply`
- [SerpWow](https://docs.trajectdata.com/serpwow/search-api/getting-started/send-requests) `serpwow`
- [Internet Archive](https://archive.org/help/aboutsearch.htm) `archive` `Keyless` — opt in through `providers`
- [Wikimedia Commons](https://commons.wikimedia.org/) `commons` `Keyless` — opt in through `providers`
- [GitHub](https://docs.github.com/en/rest/search/search) `github` `Keyless` — opt in through `providers`
- [Maven Central](https://central.sonatype.org/search/rest-api-guide/) `maven` `Keyless` — opt in through `providers`
- [npm](https://www.npmjs.com/) `npm` `Keyless` — opt in through `providers`
- [Open Library](https://openlibrary.org/dev/docs/api/search) `openlibrary` `Keyless` — opt in through `providers`
- [Wikidata](https://www.wikidata.org/) `wikidata` `Keyless` — opt in through `providers`
- Native built-in implementation `Keyless`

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
- [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/) `cloudflare` — requires `accountId` and an API token
- [Defuddle](https://defuddle.md/docs) `defuddle` `Keyless`
- [markdown.new](https://markdown.new/) `markdownnew` `Keyless`
- [ScraperAPI](https://docs.scraperapi.com/) `scraperapi`
- [Zyte](https://docs.zyte.com/zyte-api/) `zyte`
- [Browserbase](https://docs.browserbase.com/reference/api/fetch-a-page) `browserbase`
- [Context.dev](https://docs.context.dev/) `contextdev`
- [Crawlbase](https://crawlbase.com/docs/crawling-api) `crawlbase`
- [Decodo](https://help.decodo.com/docs/web-data-api-scrape-quick-start) `decodo`
- [Epochal](https://docs.epochal.com/docs/get-started/keyless) `epochal` `Keyless` — US only, opt in through `providers`
- [Oxylabs](https://developers.oxylabs.io/products/web-api/scrape) `oxylabs`
- [Scrape.do](https://scrape.do/documentation/) `scrapedo`
- [Scrapingdog](https://www.scrapingdog.com/documentation/web-scraping-api/) `scrapingdog`
- [String](https://docs.usestring.ai/) `string`
- [ZenRows](https://docs.zenrows.com/) `zenrows`
- [Alibaba Cloud IQS](https://help.aliyun.com/zh/document_detail/2983380.html) `iqs`
- [ScrapeGraphAI](https://docs.scrapegraphai.com/api-reference/endpoint/scrape) `scrapegraphai`
- [ScrapeOps](https://scrapeops.io/docs/web-scraping-api/getting-started/api-basics/) `scrapeops`
- [ScrapingFish](https://scrapingfish.com/docs/api-reference) `scrapingfish`
- [WebScrapingAPI](https://docs.webscrapingapi.com/current-api-reference/web-scraping-api) `webscrapingapi`
- [ScrapeIt](https://docs.scrapeit.io/products/web-scraping/output-formats) `scrapeit`
- [Scrapestack](https://docs.apilayer.com/scrapestack/docs/api-features) `scrapestack`
- [ScreenshotOne](https://screenshotone.com/docs/options/) `screenshotone`
- Native built-in implementation `Keyless`

If none of these providers meet your needs, you can also easily extend `core` with your own provider.
