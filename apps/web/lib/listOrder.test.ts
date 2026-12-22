import { describe, expect, it } from "vitest";
import { orderNotebooks, orderRecords } from "./listOrder";

const nb = (title: string, source_count: number, created_at: string) => ({
  title,
  source_count,
  created_at,
  updated_at: created_at,
});
const books = [nb("Ligas 10", 2, "2026-03-01"), nb("ácidos", 5, "2026-01-01"), nb("Ligas 9", 2, "2026-04-01")];
const titles = (list: { title: string }[]) => list.map((n) => n.title);

describe("ordem dos cadernos (D-299)", () => {
  it("keeps the server's order by default and never changes the list it got", () => {
    expect(titles(orderNotebooks(books, "recentes"))).toEqual(titles(books));
    orderNotebooks(books, "titulo");
    expect(books[0]!.title).toBe("Ligas 10");
  });

  it("orders titles as Portuguese does, numbers by value", () => {
    expect(titles(orderNotebooks(books, "titulo"))).toEqual(["ácidos", "Ligas 9", "Ligas 10"]);
  });

  it("puts the newest and the fullest first, ties by title", () => {
    expect(titles(orderNotebooks(books, "criacao"))).toEqual(["Ligas 9", "Ligas 10", "ácidos"]);
    expect(titles(orderNotebooks(books, "fontes"))).toEqual(["ácidos", "Ligas 9", "Ligas 10"]);
  });
});

describe("ordem dos registros (D-299)", () => {
  const rows = [
    { n: "PET", c: "Polímeros" },
    { n: "Cobre", c: "Metais" },
    { n: "Aço", c: "Metais" },
  ];
  const read = (r: { n: string; c: string }) => ({ name: r.n, klass: r.c });

  it("orders by name, or by class and then name", () => {
    expect(orderRecords(rows, "nome", read).map((r) => r.n)).toEqual(["Aço", "Cobre", "PET"]);
    expect(orderRecords(rows, "classe", read).map((r) => r.n)).toEqual(["Aço", "Cobre", "PET"]);
    expect(orderRecords(rows, "recentes", read)).toEqual(rows);
  });
});
