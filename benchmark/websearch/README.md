# WebSearch Benchmark Index

Snapshot: **2026-12-25**. This page indexes external results. It does not assign scores or combine results across leaderboards.

| Benchmark                        | Data date  | Use in this index                                                                 | Source notes                                                           |
| -------------------------------- | ---------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Artificial Analysis Search Index | 2026-12-10 | Primary general-search reference, with scores tied to specific API configurations | [AA methodology](https://artificialanalysis.ai/methodology/search-api) |
| Vals Web Search Index            | 2026-12-16 | Finance and law supplement for model-tool combinations                            | [Vals leaderboard](https://www.vals.ai/benchmarks/web_search)          |
| OpenBenchmarks Company News      | 2026-10-21 | Excluded pending a fix for the source's disclosed indexing-time bias              | [Reason for exclusion](sources/openbenchmarks.md)                      |

## Primary reference: AA's verifiable public subset

Source: [Artificial Analysis leaderboard](https://artificialanalysis.ai/agents/search-api). Search Index scores use the source's published 0-100 scale and are not recalculated by this project.

The December leaderboard covers 29 configurations from 16 providers. Its public table showed 18 scored API configurations from 12 providers and a model-only baseline.

| Display order | API configuration                     | Project ID   | Search Index |
| ------------- | ------------------------------------- | ------------ | ------------ |
| 1             | Octen Search (premier, dynamic)       | `octen`      | 86           |
| 2             | Epochal Search                        | `epochal`    | 85           |
| 3             | Perplexity Search (pplx)              | `perplexity` | 84           |
| 4             | Parallel Search (advanced, objective) | `parallel`   | 83           |
| 5             | Perplexity Search (pplx fast)         | `perplexity` | 83           |
| 6             | Keenable Search (pro)                 | `keenable`   | 83           |
| 7             | Octen Search (fast, dynamic)          | `octen`      | 82           |
| 8             | Exa Search (auto, objective)          | `exa`        | 82           |
| 9             | Yuanbao Search (flagship)             | `yuanbao`    | 82           |
| 10            | Exa Search (lite, objective)          | `exa`        | 82           |
| 11            | Keenable Search (realtime)            | `keenable`   | 82           |
| 12            | Parallel Search (fast, objective)     | `parallel`   | 82           |
| 13            | Yuanbao Search (general)              | `yuanbao`    | 80           |
| 14            | Brave Search (LLM context)            | `brave`      | 75           |
| 15            | OpenAI Web Search (medium)            | `openai`     | 74           |
| 16            | You.com Search (highlights)           | `you`        | 74           |
| 17            | Nimble Search (standard)              | `nimble`     | 74           |
| 18            | DeepSeek Search (summary)             | `deepseek`   | 69           |

Display order follows the source. Equal published integer scores do not establish a performance difference. The no-search model baseline scores **33**; it is not a provider and is excluded from this table.

The index measures task performance when a fixed answering model uses a search tool, rather than pure SERP relevance. OpenAI uses a native search tool and integration that differ from the Stirrup workflow used for third-party APIs.

## Domain supplement: Vals

These are the top three **model-tool combinations** in the Vals leaderboard. They do not establish a general ranking of search providers in isolation.

| Source rank | Model                 | Search tool   | Overall |
| ----------- | --------------------- | ------------- | ------- |
| 1           | Gemini 4 Neon (xhigh) | pplx fast     | 58.77%  |
| 2           | Claude Opus 5.5       | pplx fast     | 58.24%  |
| 3           | Claude Opus 5.5       | Parallel Fast | 57.54%  |

Vals percentages are not combined with AA's index.

## Project coverage and missing scores

WebSearch registers **63 external providers plus `native`**. The public AA scores cover **12/63** of those brands.

| Project ID        | External evidence at this snapshot                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `decodo`          | No public AA score in this snapshot                                                                 |
| `hackernews`      | No public AA score in this snapshot                                                                 |
| `kagi`            | No public AA score in this snapshot                                                                 |
| `mojeek`          | No public AA score in this snapshot                                                                 |
| `nous`            | No public AA score in this snapshot                                                                 |
| `oxylabs`         | No public AA score in this snapshot                                                                 |
| `radius`          | No public AA score in this snapshot                                                                 |
| `scrapingdog`     | No public AA score in this snapshot                                                                 |
| `searchapi`       | No public AA score in this snapshot                                                                 |
| `serpapi`         | No public AA score in this snapshot                                                                 |
| `wikipedia`       | No public AA score in this snapshot                                                                 |
| `firecrawl`       | Retains the October reference weight of 73                                                          |
| `linkup`          | AA lists flash alpha/fast/standard, but no public scores were obtained                              |
| `tavily`          | AA lists basic, but no public score was obtained                                                    |
| `tinyfish`        | AA lists web, but no public score was obtained                                                      |
| `hyperbrowser`    | Not covered by the reviewed AA configuration table                                                  |
| `serper`          | Not covered by the reviewed AA configuration table                                                  |
| `bocha`           | Not covered by the reviewed AA configuration table                                                  |
| `jina`            | Not covered by the reviewed AA configuration table                                                  |
| `scrapingbee`     | Not covered by the reviewed AA configuration table                                                  |
| `diffbot`         | Not covered by the reviewed AA configuration table                                                  |
| `brightdata`      | Not covered by the reviewed AA configuration table                                                  |
| `apify`           | Not covered by the reviewed AA configuration table                                                  |
| `doubao`          | Not covered by the reviewed AA configuration table                                                  |
| `grok`            | Not covered by the reviewed AA configuration table                                                  |
| `claude`          | Not covered by the reviewed AA configuration table                                                  |
| `gemini`          | Not covered by the reviewed AA configuration table                                                  |
| `zhipu`           | Not covered by the reviewed AA configuration table                                                  |
| `searxng`         | Self-hosted; not covered by the reviewed AA configuration table                                     |
| `baidu`           | No public AA score in this snapshot                                                                 |
| `crossref`        | No public AA score in this snapshot                                                                 |
| `dataforseo`      | No public AA score in this snapshot                                                                 |
| `europepmc`       | No public AA score in this snapshot                                                                 |
| `iqs`             | No public AA score in this snapshot                                                                 |
| `openalex`        | No public AA score in this snapshot                                                                 |
| `scrapegraphai`   | No public AA score in this snapshot                                                                 |
| `semanticscholar` | No public AA score in this snapshot                                                                 |
| `stackexchange`   | No public AA score in this snapshot                                                                 |
| `valueserp`       | No public AA score in this snapshot                                                                 |
| `webscrapingapi`  | No public AA score in this snapshot                                                                 |
| `archive`         | No public AA score in this snapshot                                                                 |
| `commons`         | No public AA score in this snapshot                                                                 |
| `github`          | No public AA score in this snapshot                                                                 |
| `maven`           | No public AA score in this snapshot                                                                 |
| `npm`             | No public AA score in this snapshot                                                                 |
| `openlibrary`     | No public AA score in this snapshot                                                                 |
| `wikidata`        | No public AA score in this snapshot                                                                 |
| `scaleserp`       | No public AA score in this snapshot                                                                 |
| `scrapeit`        | No public AA score in this snapshot                                                                 |
| `serply`          | No public AA score in this snapshot                                                                 |
| `serpwow`         | No public AA score in this snapshot                                                                 |
| `native`          | Local implementation; the sources above do not independently evaluate this project's implementation |

## Routing weights

The default search modes use the corresponding AA scores as routing references. Octen Premier, Perplexity web, Parallel advanced and Keenable realtime use their own scores when selected. Yuanbao uses the general score unless `edition` is set to `flagship` with summaries enabled. The API key determines access to that edition. Explicit provider and per-key weights take priority.

These scores describe the published benchmark configurations. Request limits, language, authentication and model settings can differ in the adapters. Providers without comparable figures keep their previous weights or start at 40. The local native implementation keeps weight 0.

The [October AA notes](sources/artificial-analysis.md) and [October Vals notes](sources/vals.md) preserve the earlier snapshots.
