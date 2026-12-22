/** Orders of the lists that are cards or rows, not tables (D-299). */

const byName = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

export const NOTEBOOK_ORDERS = ["recentes", "criacao", "titulo", "fontes"] as const;
export type NotebookOrder = (typeof NOTEBOOK_ORDERS)[number];

interface OrderedNotebook {
  title: string;
  source_count: number;
  created_at: string;
  updated_at: string;
}

/** `recentes` is the server's own order and is left as it came. */
export function orderNotebooks<T extends OrderedNotebook>(
  notebooks: readonly T[],
  order: NotebookOrder,
): T[] {
  const out = [...notebooks];
  if (order === "recentes") return out;
  return out.sort((a, b) => {
    if (order === "criacao") return b.created_at.localeCompare(a.created_at);
    if (order === "fontes" && a.source_count !== b.source_count) {
      return b.source_count - a.source_count;
    }
    return byName.compare(a.title, b.title);
  });
}

export const RECORD_ORDERS = ["recentes", "nome", "classe"] as const;
export type RecordOrder = (typeof RECORD_ORDERS)[number];

/** `recentes` is the server's own order (starred, opened or written last). */
export function orderRecords<T>(
  records: readonly T[],
  order: RecordOrder,
  read: (record: T) => { name: string | null | undefined; klass: string | null | undefined },
): T[] {
  const out = [...records];
  if (order === "recentes") return out;
  return out.sort((a, b) => {
    const [left, right] = [read(a), read(b)];
    const byClass =
      order === "classe" ? byName.compare(left.klass ?? "", right.klass ?? "") : 0;
    return byClass || byName.compare(left.name ?? "", right.name ?? "");
  });
}
