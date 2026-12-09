/**
 * Where a selection's answer continues (D-270): Dimensionar, Custo and Eco, each opened with the
 * study's parameters in its own address, so the reader does not retype what the study already
 * decided.
 *
 * What travels is only what the study *chose*: the candidates, in the ranking's order, and the
 * expression of its index. No number about a material travels — each screen asks the server
 * again. Every screen keeps its own vocabulary (`?caso=`, `?material=`, `?comparar=`…); the only
 * new words are `?materiais=` on Dimensionar and Eco, `?indice=` on Dimensionar, and
 * `?origem=selecao`, which lets the screen say where its starting point came from.
 */
import { encodeIdList } from "@/lib/idList";
import { listForSelection } from "@/lib/selectionList";
import type { LoadCase, SolverObjective } from "@/lib/types";

/** The `?origem=` a link from a selection's result carries. */
export const STUDY_ORIGIN = "selecao";

/** Mirrors `CostCurvesRequest.material_ids` (max 5) and Custo's `MAX_COMPARED`: the estimate and four more. */
export const MAX_COST_MATERIALS = 5;

/** Eco compares two alternatives first (A and B); C and D are the reader's to add. */
export const MAX_ECO_SEEDS = 2;

function href(path: string, params: URLSearchParams): string {
  // The id list keeps its commas readable, as the map's and the comparator's links do.
  return `${path}?${params.toString().replace(/%2C/g, ",")}`;
}

/**
 * Dimensionar with the candidates as the pool (`?materiais=`, capped like a list stage, D-232)
 * and the study's index (`?indice=`), which the screen turns into a load case when one of the
 * catalogue's cases produces exactly that index.
 */
export function solverHrefForStudy(ids: readonly number[], indexExpression: string | null): string {
  const params = new URLSearchParams();
  const { ids: kept } = listForSelection(ids);
  if (kept.length > 0) params.set("materiais", encodeIdList(kept));
  if (indexExpression) params.set("indice", indexExpression);
  params.set("origem", STUDY_ORIGIN);
  return href("/app/dimensionar", params);
}

/** Custo with the winner as the material estimated and the next ones compared with it. */
export function costHrefForStudy(ids: readonly number[]): string | null {
  const distinct = Array.from(new Set(ids)).slice(0, MAX_COST_MATERIALS);
  const [first, ...rest] = distinct;
  if (first === undefined) return null;
  const params = new URLSearchParams();
  params.set("material", String(first));
  if (rest.length > 0) params.set("comparar", encodeIdList(rest));
  params.set("origem", STUDY_ORIGIN);
  return href("/app/custo", params);
}

/**
 * Eco: one candidate is audited alone (`?material=`, the solver's own seed); two or more open the
 * comparison with the first two as alternatives A and B (`?modo=compare&materiais=`).
 */
export function ecoHrefForStudy(ids: readonly number[]): string | null {
  const distinct = Array.from(new Set(ids));
  if (distinct.length === 0) return null;
  const params = new URLSearchParams();
  if (distinct.length === 1) {
    params.set("material", String(distinct[0]));
  } else {
    params.set("modo", "compare");
    params.set("materiais", encodeIdList(distinct.slice(0, MAX_ECO_SEEDS)));
  }
  params.set("origem", STUDY_ORIGIN);
  return href("/app/eco", params);
}

/** Spacing is not meaning: `sqrt(E)/rho` and `sqrt(E) / rho` are one expression. */
function sameExpression(a: string, b: string): boolean {
  return a.replace(/\s+/g, "") === b.replace(/\s+/g, "");
}

/**
 * The load case whose catalogued index *is* the study's, and which of its two readings it is.
 *
 * A comparison of the two expressions as the catalogue writes them, never an evaluation: both
 * come from the server (the case's from `GET /api/solver/casos`, the study's from its result).
 * `null` when no case produces that index — a custom expression, or an index of a function the
 * case catalogue does not cover — and the screen then asks the reader to choose the case.
 */
export function caseForIndex(
  cases: readonly LoadCase[],
  expression: string,
): { caseKey: string; objective: SolverObjective } | null {
  if (expression.trim() === "") return null;
  for (const loadCase of cases) {
    if (loadCase.index_expression && sameExpression(loadCase.index_expression, expression)) {
      return { caseKey: loadCase.key, objective: "massa" };
    }
  }
  for (const loadCase of cases) {
    if (loadCase.cost_index_expression && sameExpression(loadCase.cost_index_expression, expression)) {
      return { caseKey: loadCase.key, objective: "custo" };
    }
  }
  return null;
}
