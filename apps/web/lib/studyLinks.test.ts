import { describe, expect, it } from "vitest";
import type { LoadCase } from "@/lib/types";
import { MAX_LIST_MATERIALS } from "@/lib/selectionList";
import { parseIdList } from "@/lib/idList";
import {
  MAX_COST_MATERIALS,
  caseForIndex,
  costHrefForStudy,
  ecoHrefForStudy,
  solverHrefForStudy,
} from "./studyLinks";

const query = (href: string) => new URLSearchParams(href.slice(href.indexOf("?") + 1));

describe("os links do estudo para as calculadoras (D-270)", () => {
  it("Dimensionar leva os candidatos, o índice e a origem", () => {
    const href = solverHrefForStudy([7, 3, 9], "sqrt(modulo_young) / densidade");
    expect(href.startsWith("/app/dimensionar?")).toBe(true);
    const params = query(href);
    expect(params.get("materiais")).toBe("7,3,9");
    expect(params.get("indice")).toBe("sqrt(modulo_young) / densidade");
    expect(params.get("origem")).toBe("selecao");
  });

  it("Dimensionar corta a lista no teto da etapa de lista e não repete ids", () => {
    const many = Array.from({ length: MAX_LIST_MATERIALS + 30 }, (_, i) => i + 1);
    const params = query(solverHrefForStudy([...many, 1], null));
    expect(parseIdList(params.get("materiais"))).toHaveLength(MAX_LIST_MATERIALS);
    expect(params.has("indice")).toBe(false);
  });

  it("Custo estima o primeiro e compara os seguintes, até o limite da comparação", () => {
    const params = query(costHrefForStudy([4, 8, 15, 16, 23, 42])!);
    expect(params.get("material")).toBe("4");
    expect(parseIdList(params.get("comparar"))).toEqual([8, 15, 16, 23]);
    expect(1 + parseIdList(params.get("comparar")).length).toBe(MAX_COST_MATERIALS);
    expect(params.get("origem")).toBe("selecao");
    expect(costHrefForStudy([])).toBeNull();
    expect(query(costHrefForStudy([5])!).has("comparar")).toBe(false);
  });

  it("Eco audita um candidato sozinho, e compara A e B quando há dois ou mais", () => {
    const one = query(ecoHrefForStudy([5])!);
    expect(one.get("material")).toBe("5");
    expect(one.has("modo")).toBe(false);

    const many = query(ecoHrefForStudy([5, 6, 7])!);
    expect(many.get("modo")).toBe("compare");
    expect(many.get("materiais")).toBe("5,6");
    expect(many.get("origem")).toBe("selecao");
    expect(ecoHrefForStudy([])).toBeNull();
  });
});

const loadCase = (over: Partial<LoadCase>): LoadCase =>
  ({
    key: "viga-rigidez",
    index_expression: "sqrt(modulo_young) / densidade",
    cost_index_expression: "sqrt(modulo_young) / (densidade * custo_massa)",
    ...over,
  }) as LoadCase;

describe("o caso de carga do índice do estudo (D-270)", () => {
  const cases = [
    loadCase({ key: "tirante", index_expression: "modulo_young / densidade", cost_index_expression: null }),
    loadCase({}),
  ];

  it("acha o caso cujo índice de massa é o do estudo, sem ligar para espaços", () => {
    expect(caseForIndex(cases, "sqrt(modulo_young)/densidade")).toEqual({
      caseKey: "viga-rigidez",
      objective: "massa",
    });
  });

  it("o índice gêmeo de custo escolhe o mesmo caso com o objetivo custo", () => {
    expect(caseForIndex(cases, "sqrt(modulo_young) / (densidade * custo_massa)")).toEqual({
      caseKey: "viga-rigidez",
      objective: "custo",
    });
  });

  it("um índice que nenhum caso produz não escolhe nada", () => {
    expect(caseForIndex(cases, "resistencia_tracao / custo_massa")).toBeNull();
    expect(caseForIndex(cases, "  ")).toBeNull();
  });
});
