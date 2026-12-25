# WebFetch Benchmark Index

Snapshot: **2026-12-25**. The source review did not identify a single leaderboard that combines independent evaluation, broad commercial-provider coverage, main-content quality, and full reproducibility.

This page indexes external results by what they measure. **Fetch success is not Markdown quality, and this project does not create a composite score.**

| Source                       | Data date and scale                                               | Use in this index                                                                                            | Source notes                                                           |
| ---------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Proxyway Scraping API Report | Tests from 2025-10; 11 providers, 15 target sites                 | Third-party comparison of fetch success, latency, and cost; no verifiable unified numerical ranking obtained | [Methodology and commercial disclosures](sources/proxyway.md)          |
| String Web Data Frontier     | 2026-11-20; 17 providers, 100 URLs, 8,500 requests                | Auditable fetch-success ranking; vendor-run, not an independent quality ranking                              | [Raw JSON, methodology, and limitations](sources/web-data-frontier.md) |
| SIGIR 2023 WCEB              | 2023; 8 annotated datasets                                        | Research on static HTML content extraction, not a commercial scraping API ranking                            | [Paper and code](sources/wceb.md)                                      |
| WebMainBench                 | 7,809 pages; a 545-page subset with detailed Markdown annotations | Reference for static HTML extraction quality, not a commercial scraping API ranking                          | [Data and methodology](sources/webmainbench.md)                        |

## Fetch success: String's published results

**String runs this benchmark and is also a participant. Its ranking is neither an independent recommendation order nor an overall content-quality ranking.** The source ranks are retained because per-attempt results are available for verification. Proxyway did not provide a verifiable unified numerical ranking in the reviewed material; its editorial conclusions are not converted into a second set of scores.

Sources: [published leaderboard](https://github.com/usestring/web-data-frontier-benchmark) and [dated raw JSON](https://github.com/usestring/web-data-frontier-benchmark/blob/main/official_results/benchmark-2026-11-20T17-19-35-469Z.json). Each provider made five requests to each of 100 targets. A request passes only when it returns HTTP `2xx` and the response body contains the expected text.

| Source rank | Source provider ID | Project WebFetch ID | Success rate | Passed / requests |
| ----------- | ------------------ | ------------------- | ------------ | ----------------- |
| 1           | `string`           | `string`            | 99.8%        | 499/500           |
| 2           | `scrapedo`         | `scrapedo`          | 91.2%        | 456/500           |
| 3           | `scrapfly`         | `scrapfly`          | 89.2%        | 446/500           |
| 4           | `context_dev`      | `contextdev`        | 88.4%        | 442/500           |
| 5           | `apify`            | `apify`             | 85.4%        | 427/500           |
| 6           | `firecrawl`        | `firecrawl`         | 83.0%        | 415/500           |
| 7           | `scrapingbee`      | `scrapingbee`       | 76.8%        | 384/500           |
| 8           | `scraperapi`       | `scraperapi`        | 71.2%        | 356/500           |
| 9           | `zyte`             | `zyte`              | 67.4%        | 337/500           |
| 10          | `decodo`           | `decodo`            | 66.6%        | 333/500           |
| 11          | `bright`           | `brightdata`        | 66.2%        | 331/500           |
| 12          | `nimble`           | `nimble`            | 55.6%        | 278/500           |
| 13          | `oxylabs`          | `oxylabs`           | 48.4%        | 242/500           |
| 14          | `zenrows`          | `zenrows`           | 37.6%        | 188/500           |
| 15          | `scrapingdog`      | `scrapingdog`       | 37.0%        | 185/500           |
| 16          | `scrapingant`      | `scrapingant`       | 32.8%        | 164/500           |
| 17          | `browserbase`      | `browserbase`       | 22.8%        | 114/500           |

Browserbase recorded 188 payment errors and ZenRows recorded 219 dropped connections. Both counts affect the published success rates.

Project IDs identify matching brands only. They do not establish that the benchmark used the same API, plan, or rendering strategy as this project's adapter. `bright` refers to Bright Data.

Manual weight sync (**2026-12-25**): all 17 brands in the table use their published success-rate percentages, without rounding, as default routing weights. This is a brand-level routing heuristic, not an assertion that this project's API configuration, plan, rendering options, content quality, or keyless interface was evaluated. Unranked providers retain their existing policy weights, and provider and per-key weight overrides remain supported.

## Supplementary fetch success rates

The [ScrapingTest May 2026 ranking](https://scrapingtest.com/web-scraping-api) covers two additional providers. Its [method](https://scrapingtest.com/method) averages success across 20 sites after selecting a working request tier. The [raw data](https://scrapingtest.com/data/benchmark-results/latest-data.json) uses a different test set from String. Providers covered by both retain the newer String weights.

| Source rank | Project WebFetch ID | Success rate |
| ----------- | ------------------- | ------------ |
| 7           | `scrapegraphai`     | 88.7%        |
| 8           | `webscrapingapi`    | 86.9%        |

## Project coverage and unranked providers

WebFetch registers **51 external providers plus `native`**. String covers **17/51** of those brands and Proxyway covers **10/51**. The Oxylabs adapter uses the Web API, while String tested Web Unblocker.

No comparable public results suitable for the ranking above were obtained for the following providers. Missing results are not assigned zero scores or last-place ranks.

| Project ID      | Status                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `tavily`        | Unranked                                                                                        |
| `parallel`      | Unranked                                                                                        |
| `you`           | Unranked                                                                                        |
| `exa`           | Unranked                                                                                        |
| `hyperbrowser`  | Unranked                                                                                        |
| `tinyfish`      | Unranked                                                                                        |
| `jina`          | Unranked                                                                                        |
| `keenable`      | Unranked                                                                                        |
| `octen`         | Unranked                                                                                        |
| `serper`        | Unranked                                                                                        |
| `diffbot`       | Unranked                                                                                        |
| `linkup`        | Unranked                                                                                        |
| `deepseek`      | Unranked                                                                                        |
| `bocha`         | Unranked                                                                                        |
| `doubao`        | Unranked                                                                                        |
| `claude`        | Unranked                                                                                        |
| `gemini`        | Unranked                                                                                        |
| `zhipu`         | Unranked                                                                                        |
| `browserless`   | Unranked                                                                                        |
| `cloudflare`    | Unranked                                                                                        |
| `crawlbase`     | Unranked                                                                                        |
| `defuddle`      | Unranked                                                                                        |
| `markdownnew`   | Unranked                                                                                        |
| `nous`          | Unranked                                                                                        |
| `radius`        | Unranked                                                                                        |
| `epochal`       | Unranked                                                                                        |
| `iqs`           | Unranked                                                                                        |
| `scrapeops`     | Unranked                                                                                        |
| `scrapingfish`  | Unranked                                                                                        |
| `scrapeit`      | Unranked                                                                                        |
| `scrapestack`   | Unranked                                                                                        |
| `screenshotone` | Unranked                                                                                        |
| `native`        | Local implementation; these sources do not independently evaluate this project's implementation |
