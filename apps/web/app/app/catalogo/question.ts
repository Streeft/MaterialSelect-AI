import { catalogQueryString, type CatalogQuery } from "@/lib/api";
import { enumCodec, readUrlState, textCodec, type UrlCodec, type UrlSpec } from "@/lib/urlCodecs";

/**
 * The catalogue's question as the address carries it (D-217), shared by the screen and by
 * the server page (D-283): both read the same address into the same `CatalogQuery`, under the
 * same query key, so the page the server asks for is the one the screen then reads.
 */

/** D-217: one page of the catalogue; the phone used to get all ~680 cards at once. */
export const CATALOG_PAGE_SIZE = 50;

export type QualityFilter = "" | "complete" | "gaps" | "measured" | "referenced";
export type DemoFilter = "" | "sim" | "nao";

/** A 1-based page number; anything else in the URL is page 1. */
const pageCodec: UrlCodec<number> = {
  parse: (raw) => (/^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : undefined),
  serialize: (value) => String(value),
};

/** The part of the catalogue's address that decides what the API is asked. */
export interface CatalogQuestionUrl {
  busca: string;
  classe: string;
  subclasse: string;
  qualidade: QualityFilter;
  demo: DemoFilter;
  /** D-309: "sim" brings the computed crystals. */
  calculados: "" | "sim";
  pagina: number;
  ordenar: string;
  direcao: "asc" | "desc";
}

/**
 * The names of `busca`, `classe` and `subclasse` are the ones the panel already links with
 * (D-193).
 */
export const CATALOG_QUESTION_URL: UrlSpec<CatalogQuestionUrl> = {
  busca: { param: "busca", codec: textCodec, defaultValue: "" },
  classe: { param: "classe", codec: textCodec, defaultValue: "" },
  subclasse: { param: "subclasse", codec: textCodec, defaultValue: "" },
  qualidade: {
    param: "qualidade",
    codec: enumCodec<QualityFilter>(["", "complete", "gaps", "measured", "referenced"]),
    defaultValue: "",
  },
  demo: { param: "demo", codec: enumCodec<DemoFilter>(["", "sim", "nao"]), defaultValue: "" },
  calculados: { param: "calculados", codec: enumCodec<"" | "sim">(["", "sim"]), defaultValue: "" },
  pagina: { param: "pagina", codec: pageCodec, defaultValue: 1 },
  ordenar: { param: "ordenar", codec: textCodec, defaultValue: "relevancia" },
  direcao: { param: "direcao", codec: enumCodec(["asc", "desc"] as const), defaultValue: "asc" },
};

/**
 * What the API is asked for this address. `text` is the search box as the screen uses it
 * (debounced while typing; on arrival, the address's own `busca`).
 */
export function catalogQuestion(url: CatalogQuestionUrl, text: string): CatalogQuery {
  return {
    q: text,
    classe: url.classe || null,
    subclasse: url.subclasse || null,
    qualidade: url.qualidade || null,
    demo: url.demo === "sim" ? true : url.demo === "nao" ? false : null,
    ordenar: url.ordenar,
    direcao: url.direcao,
    limit: CATALOG_PAGE_SIZE,
    offset: (url.pagina - 1) * CATALOG_PAGE_SIZE,
    facetas: true,
    ...(url.calculados === "sim" ? { calculados: true } : {}),
  };
}

/**
 * D-105/D-217: one endpoint answers the rows, the total, the chip counts and the composition
 * report. The key keeps the "materials" prefix every invalidation already targets.
 */
export function catalogQueryKey(question: CatalogQuery) {
  return ["materials", "busca", question] as const;
}

/** The API path that answers `catalogQueryKey(question)`. */
export function catalogQueryPath(question: CatalogQuery): string {
  return `/api/materials/busca${catalogQueryString(question)}`;
}

/** The question a page load carries, read from the server's view of the address. */
export function catalogQuestionFromSearch(search: string): CatalogQuery {
  const url = readUrlState(CATALOG_QUESTION_URL, search);
  return catalogQuestion(url, url.busca);
}
