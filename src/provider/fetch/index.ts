import { apify } from "./apify"
import { bocha } from "./bocha"
import { brightdata } from "./brightdata"
import { browserbase } from "./browserbase"
import { browserless } from "./browserless"
import { claude } from "./claude"
import { cloudflare } from "./cloudflare"
import { contextdev } from "./contextdev"
import { crawlbase } from "./crawlbase"
import { decodo } from "./decodo"
import { deepseek } from "./deepseek"
import { defuddle } from "./defuddle"
import { diffbot } from "./diffbot"
import { doubao } from "./doubao"
import { epochal } from "./epochal"
import { exa } from "./exa"
import { firecrawl } from "./firecrawl"
import { gemini } from "./gemini"
import { hyperbrowser } from "./hyperbrowser"
import { iqs } from "./iqs"
import { jina } from "./jina"
import { keenable } from "./keenable"
import { linkup } from "./linkup"
import { markdownnew } from "./markdownnew"
import { mcp } from "./mcp"
import { native } from "./native"
import { nimble } from "./nimble"
import { nous } from "./nous"
import { octen } from "./octen"
import { ollama } from "./ollama"
import { oxylabs } from "./oxylabs"
import { parallel } from "./parallel"
import { radius } from "./radius"
import { scrapedo } from "./scrapedo"
import { scrapegraphai } from "./scrapegraphai"
import { scrapeit } from "./scrapeit"
import { scrapeops } from "./scrapeops"
import { scraperapi } from "./scraperapi"
import { scrapestack } from "./scrapestack"
import { scrapfly } from "./scrapfly"
import { scrapingant } from "./scrapingant"
import { scrapingbee } from "./scrapingbee"
import { scrapingdog } from "./scrapingdog"
import { scrapingfish } from "./scrapingfish"
import { screenshotone } from "./screenshotone"
import { serper } from "./serper"
import { string } from "./string"
import { tavily } from "./tavily"
import { tinyfish } from "./tinyfish"
import { webscrapingapi } from "./webscrapingapi"
import { you } from "./you"
import { zenrows } from "./zenrows"
import { zhipu } from "./zhipu"
import { zyte } from "./zyte"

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
  epochal,
  claude,
  gemini,
  native,
  zhipu,
  browserless,
  cloudflare,
  defuddle,
  markdownnew,
  scraperapi,
  zyte,
  browserbase,
  contextdev,
  crawlbase,
  decodo,
  oxylabs,
  scrapedo,
  scrapingdog,
  string,
  zenrows,
  iqs,
  scrapegraphai,
  scrapeops,
  scrapingfish,
  webscrapingapi,
  scrapeit,
  scrapestack,
  screenshotone,
  ollama,
  mcp,
] as const
