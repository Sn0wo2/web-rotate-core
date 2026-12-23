import { apify } from "./apify"
import { bocha } from "./bocha"
import { brightdata } from "./brightdata"
import { claude } from "./claude"
import { deepseek } from "./deepseek"
import { diffbot } from "./diffbot"
import { doubao } from "./doubao"
import { exa } from "./exa"
import { firecrawl } from "./firecrawl"
import { gemini } from "./gemini"
import { hyperbrowser } from "./hyperbrowser"
import { jina } from "./jina"
import { keenable } from "./keenable"
import { linkup } from "./linkup"
import { native } from "./native"
import { nimble } from "./nimble"
import { nous } from "./nous"
import { octen } from "./octen"
import { parallel } from "./parallel"
import { radius } from "./radius"
import { scrapfly } from "./scrapfly"
import { scrapingant } from "./scrapingant"
import { scrapingbee } from "./scrapingbee"
import { serper } from "./serper"
import { tavily } from "./tavily"
import { tinyfish } from "./tinyfish"
import { you } from "./you"
import { zhipu } from "./zhipu"

export const FETCH_PROVIDERS = [
  tavily,
  parallel,
  radius,
  you,
  exa,
  hyperbrowser,
  firecrawl,
  nous,
  tinyfish,
  jina,
  keenable,
  nimble,
  octen,
  serper,
  scrapingant,
  scrapingbee,
  scrapfly,
  diffbot,
  brightdata,
  apify,
  linkup,
  deepseek,
  bocha,
  doubao,
  claude,
  gemini,
  native,
  zhipu,
] as const
