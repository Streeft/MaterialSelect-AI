import { describe, expect, it } from "vitest";
import { decodeMapState } from "./url-state";
import { mapHrefForStudy } from "./mapUrl";

function paramsOf(href: string): URLSearchParams {
  return new URLSearchParams(href.slice(href.indexOf("?") + 1));
}

describe("mapHrefForStudy (D-269)", () => {
  it("põe o índice de duas propriedades no mapa, densidade no X, e pede a linha", () => {
    const params = paramsOf(
      mapHrefForStudy([4, 7], 7, {
        expression: "modulo_young / densidade",
        goal: "minimize",
        property_slugs: ["densidade", "modulo_young"],
      }),
    );
    const state = decodeMapState(params.get("estado") ?? "");
    expect(state?.xAxis?.property).toBe("densidade");
    expect(state?.yAxis?.property).toBe("modulo_young");
    expect(state?.indexMode).toBe("custom");
    expect(state?.customExpression).toBe("modulo_young / densidade");
    expect(state?.indexGoal).toBe("minimize");
    expect(params.get("com_linha")).toBe("1");
    expect(params.get("materiais")).toBe("4,7");
    expect(params.get("destaque")).toBe("7");
  });

  it("sem índice de duas propriedades, abre só os candidatos, como antes", () => {
    const href = mapHrefForStudy([1, 3], 1, {
      expression: "resistencia / densidade / custo",
      goal: "maximize",
      property_slugs: ["custo", "densidade", "resistencia"],
    });
    expect(href).toBe("/app/mapas?materiais=1,3&destaque=1");
    expect(mapHrefForStudy([1, 3], undefined, null)).toBe("/app/mapas?materiais=1,3");
  });
});
