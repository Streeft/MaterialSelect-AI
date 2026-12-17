import { describe, expect, it } from "vitest";
import { hashKey } from "@tanstack/react-query";
import { readUrlState } from "@/lib/urlCodecs";
import {
  CATALOG_PAGE_SIZE,
  CATALOG_QUESTION_URL,
  catalogQueryKey,
  catalogQueryPath,
  catalogQuestion,
  catalogQuestionFromSearch,
} from "./question";

describe("a pergunta do catálogo lida do endereço (D-283)", () => {
  it("sem nada no endereço: primeira página, por relevância, com as contagens dos filtros", () => {
    const question = catalogQuestionFromSearch("");
    expect(question).toEqual({
      q: "",
      classe: null,
      subclasse: null,
      qualidade: null,
      demo: null,
      ordenar: "relevancia",
      direcao: "asc",
      limit: CATALOG_PAGE_SIZE,
      offset: 0,
      facetas: true,
    });
    expect(catalogQueryPath(question)).toBe(`/api/materials/busca?limit=${CATALOG_PAGE_SIZE}&facetas=true`);
  });

  it("o servidor e a tela chegam à mesma chave para o mesmo endereço", () => {
    const search = "?busca=a%C3%A7o&classe=metais&qualidade=gaps&demo=nao&pagina=3&ordenar=nome&direcao=desc&visao=gallery&sel=1.2";
    const server = catalogQueryKey(catalogQuestionFromSearch(search));
    // The screen: the same reading, with the search box as typed (not yet debounced).
    const url = readUrlState(CATALOG_QUESTION_URL, search);
    const screen = catalogQueryKey(catalogQuestion(url, url.busca));
    expect(hashKey(server)).toBe(hashKey(screen));
    const question = server[2];
    expect(question).toMatchObject({ q: "aço", classe: "metais", qualidade: "gaps", demo: false, offset: 100 });
    expect(catalogQueryPath(question)).toBe(
      "/api/materials/busca?q=a%C3%A7o&classe=metais&qualidade=gaps&demo=false&ordenar=nome&direcao=desc&limit=50&offset=100&facetas=true",
    );
  });

  it("um valor malformado volta ao padrão, nunca é consertado", () => {
    const question = catalogQuestionFromSearch("?pagina=0&qualidade=otima&demo=talvez&direcao=lado");
    expect(question).toMatchObject({ offset: 0, qualidade: null, demo: null, direcao: "asc" });
  });
});
