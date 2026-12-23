import { apify } from "./apify"
import { bocha } from "./bocha"
import { brave } from "./brave"
import { brightdata } from "./brightdata"
import { claude } from "./claude"
import { deepseek } from "./deepseek"
import { diffbot } from "./diffbot"
import { doubao } from "./doubao"
import { exa } from "./exa"
import { firecrawl } from "./firecrawl"
import { gemini } from "./gemini"
import { grok } from "./grok"
import { hyperbrowser } from "./hyperbrowser"
import { jina } from "./jina"
import { keenable } from "./keenable"
import { linkup } from "./linkup"
import { native } from "./native"
import { nimble } from "./nimble"
import { nous } from "./nous"
import { octen } from "./octen"
import { openai } from "./openai"
import { parallel } from "./parallel"
import { perplexity } from "./perplexity"
import { radius } from "./radius"
import { scrapingbee } from "./scrapingbee"
import { searxng } from "./searxng"
import { serper } from "./serper"
import { tavily } from "./tavily"
import { tinyfish } from "./tinyfish"
import { you } from "./you"
import { zhipu } from "./zhipu"

export const SEARCH_PROVIDERS = [
  perplexity,
  octen,
  tavily,
  parallel,
  radius,
  you,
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
] as const
