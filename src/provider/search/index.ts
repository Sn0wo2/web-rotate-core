import { apify } from "./apify"
import { archive } from "./archive"
import { baidu } from "./baidu"
import { bocha } from "./bocha"
import { brave } from "./brave"
import { brightdata } from "./brightdata"
import { chatgpt } from "./chatgpt"
import { claude } from "./claude"
import { commons } from "./commons"
import { contextdev } from "./contextdev"
import { crossref } from "./crossref"
import { dataforseo } from "./dataforseo"
import { decodo } from "./decodo"
import { deepseek } from "./deepseek"
import { diffbot } from "./diffbot"
import { doubao } from "./doubao"
import { epochal } from "./epochal"
import { europepmc } from "./europepmc"
import { exa } from "./exa"
import { firecrawl } from "./firecrawl"
import { gemini } from "./gemini"
import { github } from "./github"
import { grok } from "./grok"
import { hackernews } from "./hackernews"
import { hyperbrowser } from "./hyperbrowser"
import { iqs } from "./iqs"
import { jina } from "./jina"
import { kagi } from "./kagi"
import { keenable } from "./keenable"
import { kimicode } from "./kimicode"
import { linkup } from "./linkup"
import { maven } from "./maven"
import { mcp } from "./mcp"
import { mojeek } from "./mojeek"
import { native } from "./native"
import { nimble } from "./nimble"
import { nous } from "./nous"
import { npm } from "./npm"
import { octen } from "./octen"
import { ollama } from "./ollama"
import { openai } from "./openai"
import { openalex } from "./openalex"
import { openlibrary } from "./openlibrary"
import { oxylabs } from "./oxylabs"
import { parallel } from "./parallel"
import { perplexity } from "./perplexity"
import { radius } from "./radius"
import { scaleserp } from "./scaleserp"
import { scrapegraphai } from "./scrapegraphai"
import { scrapeit } from "./scrapeit"
import { scrapingbee } from "./scrapingbee"
import { scrapingdog } from "./scrapingdog"
import { searchapi } from "./searchapi"
import { searxng } from "./searxng"
import { semanticscholar } from "./semanticscholar"
import { serpapi } from "./serpapi"
import { serper } from "./serper"
import { serply } from "./serply"
import { serpwow } from "./serpwow"
import { stackexchange } from "./stackexchange"
import { tavily } from "./tavily"
import { tinyfish } from "./tinyfish"
import { valueserp } from "./valueserp"
import { webscrapingapi } from "./webscrapingapi"
import { wikidata } from "./wikidata"
import { wikipedia } from "./wikipedia"
import { you } from "./you"
import { yuanbao } from "./yuanbao"
import { zhipu } from "./zhipu"
export const SEARCH_PROVIDERS = [
  chatgpt,
  kimicode,
  perplexity,
  octen,
  tavily,
  parallel,
  radius,
  you,
  yuanbao,
  nimble,
  exa,
  brave,
  hyperbrowser,
  firecrawl,
  nous,
  tinyfish,
  keenable,
  serper,
  searxng,
  bocha,
  jina,
  scrapingbee,
  diffbot,
  brightdata,
  apify,
  linkup,
  doubao,
  deepseek,
  openai,
  grok,
  claude,
  gemini,
  native,
  zhipu,
  hackernews,
  kagi,
  mojeek,
  contextdev,
  ollama,
  searchapi,
  serpapi,
  wikipedia,
  decodo,
  epochal,
  oxylabs,
  scrapingdog,
  baidu,
  crossref,
  dataforseo,
  europepmc,
  iqs,
  openalex,
  scrapegraphai,
  semanticscholar,
  stackexchange,
  valueserp,
  webscrapingapi,
  archive,
  commons,
  github,
  maven,
  npm,
  openlibrary,
  wikidata,
  scaleserp,
  scrapeit,
  serply,
  serpwow,
  mcp,
] as const
