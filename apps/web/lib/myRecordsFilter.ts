import type { Bookmark, MaterialListItem, Process } from "@/lib/types";
import { bookmarkClass, bookmarkName } from "@/components/my-records/bookmark";
import { matchesQuery } from "@/lib/search";
import { RECORD_ORDERS, type RecordOrder } from "@/lib/listOrder";
import { enumCodec, textCodec, type UrlSpec } from "@/lib/urlState";

/** What "Meus registros" keeps in the address (D-219): the search, the class and the kind. */
export const RECORD_KINDS = ["todos", "material", "processo"] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** D-232b (F6): which of the three lists the page shows; "todos" shows the three. */
export const RECORD_VIEWS = ["todos", "favoritos", "recentes", "proprios"] as const;
export type RecordView = (typeof RECORD_VIEWS)[number];

export interface RecordFilters {
  visao: RecordView;
  q: string;
  /** Class slug; empty is every class. */
  classe: string;
  tipo: RecordKind;
  /** D-299: the order of the three lists. */
  ordem: RecordOrder;
}

export const MY_RECORDS_URL: UrlSpec<RecordFilters> = {
  visao: { param: "visao", codec: enumCodec(RECORD_VIEWS), defaultValue: "todos" },
  q: { param: "q", codec: textCodec, defaultValue: "" },
  classe: { param: "classe", codec: textCodec, defaultValue: "" },
  tipo: {
    param: "tipo",
    codec: enumCodec(RECORD_KINDS),
    defaultValue: "todos",
  },
  ordem: { param: "ordem", codec: enumCodec(RECORD_ORDERS), defaultValue: "recentes" },
};

/** Stable identity of a bookmark across both universes. */
export function bookmarkKey(bookmark: Bookmark): string {
  const id = bookmark.material?.id ?? bookmark.process?.id;
  return `${bookmark.universe}-${id}`;
}

export function filterBookmarks(
  bookmarks: Bookmark[],
  f: RecordFilters,
): Bookmark[] {
  return bookmarks.filter((b) => {
    if (f.tipo === "material" && b.universe !== "material") return false;
    if (f.tipo === "processo" && b.universe !== "process") return false;
    if (f.classe && bookmarkClass(b)?.slug !== f.classe) return false;
    return matchesQuery(f.q, bookmarkName(b), bookmarkClass(b)?.name);
  });
}

/** The own processes (D-320), under the same search and filters as the rest. */
export function filterOwnProcesses(processes: Process[], f: RecordFilters): Process[] {
  if (f.tipo === "material") return [];
  return processes.filter(
    (p) => (!f.classe || p.class_slug === f.classe) && matchesQuery(f.q, p.name, p.class_name),
  );
}

/** The own materials: a filter on processes leaves none. */
export function filterOwn(
  records: MaterialListItem[],
  f: RecordFilters,
): MaterialListItem[] {
  if (f.tipo === "processo") return [];
  return records.filter(
    (m) =>
      (!f.classe || m.class_slug === f.classe) &&
      matchesQuery(f.q, m.name, m.class_name),
  );
}

/** The classes present in the user's records, for the class filter. */
export function classOptions(
  bookmarkLists: Bookmark[],
  own: Pick<MaterialListItem, "class_slug" | "class_name">[],
): { value: string; label: string }[] {
  const map = new Map<string, string>();
  for (const b of bookmarkLists) {
    const k = bookmarkClass(b);
    if (k) map.set(k.slug, k.name);
  }
  for (const m of own) map.set(m.class_slug, m.class_name);
  return [...map.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}
