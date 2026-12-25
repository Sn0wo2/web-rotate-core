import get from "es-toolkit/compat/get"
import { clamp } from "es-toolkit/math"
import { isPlainObject as isRecord } from "es-toolkit/predicate"

import { apiJSON } from "../../shared/http"
import { firstList, urlParams } from "../utils"
import type { SearchProvider } from "./types"
import { searchResponse } from "./utils"

export const europepmc = {
  id: "europepmc" as const,
  weight: 40,
  optIn: true,
  keyless: true,
  run: async ({ settings, queries, signal, globals }) => {
    const endpoint = urlParams(new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search"), {
      ...settings,
      query: queries[0],
      format: "json",
      pageSize: clamp(globals.searchResults, 1, 1000),
    })
    const payload = await apiJSON(endpoint.href, signal, { label: "europepmc" })
    return searchResponse(
      {},
      firstList(get(payload, "resultList.result"))
        .filter(isRecord)
        .map((item) => ({
          url: item.source && item.id ? `https://europepmc.org/article/${item.source}/${item.id}` : undefined,
          title: item.title,
          published: item.firstPublicationDate,
          content: item.abstractText,
          doi: item.doi,
          authors: item.authorString,
          journal: item.journalTitle,
        })),
    )
  },
} satisfies SearchProvider
