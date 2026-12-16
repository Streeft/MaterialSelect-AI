import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IndexCard, IndexPicker, describeCustomIndex, describeIndex } from "./IndexCard";
import { ResultsView, type ResultsTab } from "./ResultsView";
import { ptBR } from "@/lib/i18n";
import { copyTablesText } from "@/lib/i18n-copy-tables";
import { findA11yViolations, describeViolations } from "@/lib/testing/axe";
import type { PerformanceIndex, RunResult, RunWinner } from "@/lib/types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// D-269: the candidate's sheet opened beside the result reads the material.
const getMaterial = vi.fn();
const trackUsage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/usage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/usage")>()),
  trackUsage,
}));

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getMaterial: (id: number) => getMaterial(id),
}));

function makeIndex(overrides: Partial<PerformanceIndex> = {}): PerformanceIndex {
  return {
    id: 1,
    name: "Viga leve limitada por rigidez",
    slug: "viga-leve-rigidez",
    expression: "modulo_young ** 0.5 / densidade",
    goal: "maximize",
    description: null,
    assumptions: {
      funcao: "Viga em flexão",
      geometria: "Seção livre, comprimento fixo",
      objetivo: "Minimizar massa",
      restricao: "Rigidez à flexão especificada",
      referencia: "Ashby, Material Selection in Mechanical Design",
    },
    dimension: "kilogram ** 0.5 / meter ** 0.5 / second",
    is_demo: true,
    ...overrides,
  };
}

const t = ptBR.indexCard;

describe("IndexCard", () => {
  it("states the conditions of validity without asking for a click", () => {
    render(<IndexCard index={describeIndex(makeIndex())} />);

    // §3.1 of the proposal: an index is only valid under the function, geometry,
    // objective and constraint it was derived from.
    expect(screen.getByText(t.assumptionFuncao)).toBeInTheDocument();
    expect(screen.getByText("Viga em flexão")).toBeInTheDocument();
    expect(screen.getByText("Seção livre, comprimento fixo")).toBeInTheDocument();
    expect(screen.getByText("Rigidez à flexão especificada")).toBeInTheDocument();
    expect(
      screen.getByText(/Ashby, Material Selection in Mechanical Design/),
    ).toBeInTheDocument();
    expect(screen.getByText(t.warning)).toBeInTheDocument();
  });

  it("shows every declared assumption, including one nobody translated", () => {
    const index = makeIndex({
      assumptions: { funcao: "Tirante", carga_axial: "Estática" },
    });
    render(<IndexCard index={describeIndex(index)} />);

    // A key the interface does not know about is data, not noise: hiding it
    // would make the card claim the index says less than it does.
    expect(screen.getByText("Carga axial")).toBeInTheDocument();
    expect(screen.getByText("Estática")).toBeInTheDocument();
  });

  it("says a custom expression has no declared hypotheses instead of inventing them", () => {
    render(<IndexCard index={describeCustomIndex("modulo_young / densidade", "maximize")} />);

    expect(screen.getByText(t.noAssumptions)).toBeInTheDocument();
    expect(screen.getByText(t.noAssumptionsHint)).toBeInTheDocument();
    expect(screen.queryByText(t.assumptionFuncao)).not.toBeInTheDocument();
  });

  it("prints the slope the backend computed, and the reason when there is none", () => {
    const { rerender } = render(
      <IndexCard
        index={describeIndex(makeIndex())}
        indexLine={{ available: true, orientation: "oblique", slope: 2, unavailableReason: null }}
      />,
    );
    // "2,000", not "2.000": a slope of two must not read as two thousand to the
    // reader the interface is written for.
    expect(screen.getByText("2,000")).toBeInTheDocument();

    rerender(
      <IndexCard
        index={describeIndex(makeIndex())}
        indexLine={{
          available: false,
          orientation: null,
          slope: null,
          unavailableReason: "A expressão não usa nenhum dos dois eixos.",
        }}
      />,
    );
    expect(screen.getByText("A expressão não usa nenhum dos dois eixos.")).toBeInTheDocument();
    expect(screen.queryByText("2,000")).not.toBeInTheDocument();
  });
});

describe("IndexPicker", () => {
  it("shows the hypotheses of each option before the choice is made", () => {
    render(<IndexPicker indices={[makeIndex()]} value="none" onChange={() => {}} />);

    // The whole point of replacing the <select>: an <option> cannot say why an
    // index applies, so the reader had to choose first and find out later.
    expect(screen.getByText("Viga em flexão")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Viga leve/ })).not.toBeChecked();
  });

  it("reports the chosen slug", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<IndexPicker indices={[makeIndex()]} value="none" onChange={onChange} />);

    await user.click(screen.getByRole("radio", { name: /Viga leve/ }));
    expect(onChange).toHaveBeenCalledWith("viga-leve-rigidez");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <IndexPicker indices={[makeIndex()]} value="viga-leve-rigidez" onChange={() => {}} />,
    );
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);
  });
});

const s = ptBR.selection;

/** The winner the backend sends (`RunResult.winner`): every field present. */
function winner(overrides: Partial<RunWinner> = {}): RunWinner {
  return {
    kind: "none",
    names: [],
    reason: "no_objective",
    score: null,
    method: null,
    contributions: [],
    index_value: null,
    value: null,
    maximize: null,
    ...overrides,
  };
}

function makeResult(overrides: Partial<RunResult> = {}): RunResult {
  return {
    universe: "material",
    initial_count: 10,
    combinator: "AND",
    final_count: 3,
    funnel: [
      { label: "Densidade ≤ 3", operator: "lte", passed: 6, remaining: 6 },
      { label: "Módulo ≥ 60", operator: "gte", passed: 3, remaining: 3 },
    ],
    stages: [
      {
        position: 0,
        kind: "limit",
        label: null,
        enabled: true,
        passed: 3,
        remaining: 3,
        steps: [],
      },
    ],
    candidates: [
      { record_id: 1, name: "Liga A", class_name: "Metais", index_value: 12, score: 0.9, rank: 1 },
      {
        record_id: 2,
        name: "Liga B",
        class_name: "Metais",
        index_value: null,
        score: 0.42,
        rank: 2,
      },
    ],
    index: {
      name: "Rigidez específica",
      expression: "modulo_young / densidade",
      goal: "maximize",
      dimension: "meter ** 2 / second ** 2",
      variables: ["modulo_young", "densidade"],
      values: [
        { record_id: 1, name: "Liga A", class_name: "Metais", value: 12, undefined_reason: null },
        {
          record_id: 2,
          name: "Liga B",
          class_name: "Metais",
          value: null,
          undefined_reason: "Sem valor para densidade",
        },
      ],
      defined_count: 1,
      undefined_count: 1,
    },
    ranking: null,
    winner: winner({ kind: "index", reason: null, names: ["Liga A"], value: 12, maximize: true }),
    ...overrides,
  };
}

/** A results block by its anchor — the address the in-page nav links to. */
function block(container: HTMLElement, id: string): HTMLElement {
  const found = container.querySelector<HTMLElement>(`#${id}`);
  if (!found) throw new Error(`Nenhum bloco com âncora #${id}`);
  return found;
}

describe("ResultsView", () => {
  it("shows how many candidates each stage eliminated", () => {
    const { container } = render(<ResultsView result={makeResult()} initialTab="eliminados" />);

    const funnel = block(container, "funil");
    // 10 → 6 → 3: the two stages dropped 4 and 3.
    expect(within(funnel).getByText(`−4 ${s.eliminated}`)).toBeInTheDocument();
    expect(within(funnel).getByText(`−3 ${s.eliminated}`)).toBeInTheDocument();
  });

  it("keeps every block reachable in a tab, under the address it always had", async () => {
    // D-85: the six stacked blocks became tabs. Nothing was removed, and each
    // block kept its id, so a link pasted before ("…#proveniencia") still lands.
    const cases: [ResultsTab, string][] = [
      ["eliminados", "funil"],
      ["ranking", "candidatos"],
      ["origem", "proveniencia"],
    ];
    for (const [tab, id] of cases) {
      const { container, unmount } = render(<ResultsView result={makeResult()} initialTab={tab} />);
      expect(block(container, id)).toBeInTheDocument();
      unmount();
    }
    render(<ResultsView result={makeResult()} />);
    for (const name of [s.tabSummary, s.tabRanking, s.tabExcluded, s.tabSensitivity, s.tabProvenance]) {
      expect(screen.getByRole("tab", { name: new RegExp(name) })).toBeInTheDocument();
    }
  });

  it("writes how many candidates left a minimum-level criterion for having no level (D-126)", () => {
    render(
      <ResultsView
        result={makeResult({
          funnel: [
            {
              label: "Durabilidade ≥ Aceitável",
              operator: "level_at_least",
              passed: 4,
              remaining: 4,
              without_level: 3,
            },
          ],
        })}
        initialTab="eliminados"
      />,
    );
    expect(screen.getByText(new RegExp(ptBR.selection.withoutLevelNote(3)))).toBeInTheDocument();
  });

  it("opens the tab a pasted address points at", () => {
    window.history.replaceState(null, "", "/app/selecao?etapa=resultados#excluidos");
    render(<ResultsView result={makeResult()} />);
    expect(screen.getByRole("tab", { name: new RegExp(s.tabExcluded) })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    window.history.replaceState(null, "", "/");
  });

  it("names the winner and why, from the backend's numbers", () => {
    render(
      <ResultsView
        result={makeResult({
          ranking: {
            normalization: "minmax",
            method: "weighted_sum",
            criteria: ["densidade", "modulo_young"],
            ranked: [
              {
                record_id: 1,
                name: "Liga A",
                score: 0.9,
                rank: 1,
                contributions: [
                  { key: "densidade", label: "Densidade", raw: 2.7, normalized: 0.8, weight: 0.5, contribution: 0.4 },
                  { key: "modulo_young", label: "Módulo de Young", raw: 70, normalized: 1, weight: 0.5, contribution: 0.5 },
                ],
              },
            ],
            excluded: [],
            sensitivity: [],
          },
          winner: winner({
            kind: "ranked",
            reason: null,
            names: ["Liga A"],
            score: 0.9,
            method: "weighted_sum",
            contributions: [
              { key: "densidade", label: "Densidade", raw: 2.7, normalized: 0.8, weight: 0.5, contribution: 0.4 },
              { key: "modulo_young", label: "Módulo de Young", raw: 70, normalized: 1, weight: 0.5, contribution: 0.5 },
            ],
            index_value: 12,
          }),
        })}
      />,
    );
    expect(screen.getByRole("heading", { name: s.winnerTitle("Liga A") })).toBeInTheDocument();
    expect(screen.getByText(s.winnerWeighted("0,900"))).toBeInTheDocument();
    expect(screen.getByText(s.winnerPassed(10, 3))).toBeInTheDocument();
  });

  it("names every material tied at first place", () => {
    const tie = (id: number, name: string) => ({
      record_id: id,
      name,
      score: 0.5,
      rank: 1,
      contributions: [],
    });
    render(
      <ResultsView
        result={makeResult({
          ranking: {
            normalization: "topsis",
            method: "topsis",
            criteria: ["densidade"],
            ranked: [tie(1, "Liga A"), tie(2, "Liga B")],
            excluded: [],
            sensitivity: [],
          },
          winner: winner({
            kind: "ranked",
            reason: null,
            names: ["Liga A", "Liga B"],
            score: 0.5,
            method: "topsis",
          }),
        })}
      />,
    );
    expect(screen.getByRole("heading", { name: s.winnerTie("Liga A e Liga B") })).toBeInTheDocument();
  });

  it("declares no winner when the run only filtered, and says why", () => {
    render(<ResultsView result={makeResult({ index: null, ranking: null, winner: winner() })} />);
    expect(screen.getByRole("heading", { name: s.winnerNoneTitle })).toBeInTheDocument();
    expect(screen.getByText(s.winnerNone.no_objective)).toBeInTheDocument();
  });

  it("with an index and no ranking, names the best defined index value", () => {
    render(<ResultsView result={makeResult()} />);
    // Liga B's index is undefined; the winner is read from the defined values only.
    expect(screen.getByRole("heading", { name: s.winnerTitle("Liga A") })).toBeInTheDocument();
  });

  it("says what produced the numbers, and stays silent about what was not used", () => {
    const { container } = render(<ResultsView result={makeResult()} initialTab="origem" />);

    const provenance = block(container, "proveniencia");
    expect(within(provenance).getByText("modulo_young / densidade")).toBeInTheDocument();
    // No ranking in this run: the normalisation and the criteria say so instead
    // of showing the defaults as if they had been chosen.
    expect(within(provenance).getAllByText(s.provNone).length).toBeGreaterThan(0);
    expect(within(provenance).queryByText(s.normMinmax)).not.toBeInTheDocument();
  });

  it("names an undefined index value as absent, with the backend's reason", () => {
    render(<ResultsView result={makeResult()} />);

    const table = screen.getByRole("table");
    expect(within(table).getByText(ptBR.quality.AUSENTE)).toBeInTheDocument();
    expect(within(table).getByText("Sem valor para densidade")).toBeInTheDocument();
    // The guarantee behind the badge: absence never becomes a number or a dash.
    expect(within(table).queryByText("0")).not.toBeInTheDocument();
    expect(within(table).queryByText("—")).not.toBeInTheDocument();
  });

  it("does not print a usage-limit notice on the screen that recommends", () => {
    render(<ResultsView result={makeResult()} />);

    expect(screen.queryByText(/Limite de uso/)).not.toBeInTheDocument();
  });

  it("breaks a score into its criteria in words, not only in colour", () => {
    const result = makeResult({
      ranking: {
        normalization: "minmax",
        method: "weighted_sum",
        criteria: ["densidade", "modulo_young"],
        ranked: [
          {
            record_id: 1,
            name: "Liga A",
            score: 0.9,
            rank: 1,
            contributions: [
              {
                key: "densidade",
                label: "Densidade",
                raw: 2.7,
                normalized: 0.8,
                weight: 0.5,
                contribution: 0.4,
              },
              {
                key: "modulo_young",
                label: "Módulo de Young",
                raw: 70,
                normalized: 1,
                weight: 0.5,
                contribution: 0.5,
              },
            ],
          },
        ],
        excluded: [],
        sensitivity: [],
      },
    });
    const { container } = render(<ResultsView result={result} initialTab="ranking" />);

    // The breakdown is its own block now: inside the ranking table it competed
    // with the ranking for the same glance, and it is the part people argue
    // about, so it gets a title and an anchor of its own.
    const contributions = block(container, "contribuicoes");
    expect(within(contributions).getByText("Densidade")).toBeInTheDocument();
    expect(within(contributions).getByText("0,400")).toBeInTheDocument();
    expect(within(contributions).getByText("Módulo de Young")).toBeInTheDocument();
    expect(within(contributions).getByText("0,500")).toBeInTheDocument();
  });

  it.each([
    ["topsis", s.methodTopsis],
    ["promethee", s.methodPromethee],
  ])(
    "names the %s method and stays silent about a normalization it never ran",
    (method, methodLabel) => {
      // rank_topsis/rank_promethee (backend) set RankingResult.normalization
      // to the method's own name, not a real normalization choice — the
      // provenance panel used to read that value through
      // `=== "vector" ? normVector : normMinmax`, so anything that was not
      // literally "vector" fell through and printed "Normalização: Min-máx"
      // for a TOPSIS or PROMETHEE run. This is the regression test.
      const result = makeResult({
        ranking: {
          normalization: method,
          method,
          criteria: ["densidade"],
          ranked: [
            {
              record_id: 1,
              name: "Liga A",
              score: 0.7,
              rank: 1,
              contributions: [
                {
                  key: "densidade",
                  label: "Densidade",
                  raw: 2.7,
                  normalized: 0.5,
                  weight: 1,
                  contribution: 0.5,
                },
              ],
            },
          ],
          excluded: [],
          sensitivity: [],
        },
      });
      const { container } = render(<ResultsView result={result} initialTab="origem" />);

      const provenance = block(container, "proveniencia");
      expect(within(provenance).getByText(methodLabel)).toBeInTheDocument();
      expect(within(provenance).queryByText(s.normalization)).not.toBeInTheDocument();
      expect(within(provenance).queryByText(s.normMinmax)).not.toBeInTheDocument();
      expect(within(provenance).queryByText(s.normVector)).not.toBeInTheDocument();
    },
  );

  it("shows the real normalization for weighted_sum, alongside the method", () => {
    const result = makeResult({
      ranking: {
        normalization: "vector",
        method: "weighted_sum",
        criteria: ["densidade"],
        ranked: [],
        excluded: [],
        sensitivity: [],
      },
    });
    const { container } = render(<ResultsView result={result} initialTab="origem" />);

    const provenance = block(container, "proveniencia");
    expect(within(provenance).getByText(s.methodWeightedSum)).toBeInTheDocument();
    expect(within(provenance).getByText(s.normVector)).toBeInTheDocument();
  });
});

describe("ResultsView: a ficha do candidato ao lado, e a volta ao estudo (D-269)", () => {
  it("o nome abre a ficha num painel, e fechar devolve ao resultado intacto", async () => {
    const user = userEvent.setup();
    getMaterial.mockResolvedValue({
      id: 1,
      name: "Liga A",
      description: "Uma liga de teste.",
      includes_demo: true,
      property_groups: [],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ResultsView result={makeResult()} initialTab="ranking" />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("button", { name: s.peek.open("Liga A") }));
    const dialog = await screen.findByRole("dialog", { name: "Liga A" });
    expect(getMaterial).toHaveBeenCalledWith(1);
    expect(await within(dialog).findByText("Uma liga de teste.")).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.demoData.badge)).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: ptBR.ds.sidePeekOpen })).toHaveAttribute(
      "href",
      "/app/materiais/1",
    );

    await user.click(within(dialog).getByRole("button", { name: s.peek.back }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // The result is still on screen: the ranking tab and its rows.
    expect(screen.getByRole("button", { name: s.peek.open("Liga B") })).toBeInTheDocument();
  });

  it("leva os candidatos para a bandeja com um botão, sem redigitar (D-269)", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ResultsView result={makeResult()} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole("button", { name: ptBR.tray.takeMany(2) })).toBeInTheDocument();
  });
});

describe("ResultsView: Copiar tabela do funil (D-164)", () => {
  it("copia o funil com a contagem de cada estágio e o que não se aplica escrito", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { container } = render(<ResultsView result={makeResult()} initialTab="eliminados" />);

    await user.click(screen.getByRole("button", { name: copyTablesText.funnel.aria }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const rows = (writeText.mock.calls[0]?.[0] as string).split("\n").map((l) => l.split("\t"));
    expect(rows[0]?.[0]).toBe(copyTablesText.funnel.stage);
    expect(rows[1]?.slice(0, 2)).toEqual([copyTablesText.funnel.initial, "10"]);
    expect(rows[2]?.[2]).toBe("4");
    for (const row of rows) for (const field of row) expect(field).not.toBe("");
    expect(describeViolations(await findA11yViolations(container))).toBe("");
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  });
});

describe("ResultsView: Copiar tabela dos estágios (D-173)", () => {
  it("copia os estágios com o nome da tela, o desligado dito e as contagens", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const result = makeResult({
      stages: [
        { position: 0, kind: "limit", label: "Só metais leves", enabled: true, passed: 5, remaining: 5, steps: [] },
        { position: 1, kind: "tree", label: null, enabled: false, passed: 7, remaining: 5, steps: [] },
      ],
    });
    const { container } = render(<ResultsView result={result} initialTab="eliminados" />);

    await user.click(screen.getByRole("button", { name: copyTablesText.stages.aria }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const rows = (writeText.mock.calls[0]?.[0] as string).split("\n").map((l) => l.split("\t"));
    expect(rows[0]).toEqual([
      ptBR.selection.stagesTitle,
      ptBR.selection.stagePassedAlone,
      ptBR.selection.stageRemaining,
    ]);
    expect(rows[1]).toEqual(["Só metais leves", "5", "5"]);
    expect(rows[2]).toEqual([`${ptBR.selection.stageNumber(2, "tree")} (${ptBR.selection.stageDisabled})`, "7", "5"]);
    // The funnel button and this one are two buttons with two names.
    expect(screen.getByRole("button", { name: copyTablesText.funnel.aria })).toBeInTheDocument();
    expect(describeViolations(await findA11yViolations(container))).toBe("");
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  });
});

describe("ResultsView: reprovados, um a um (D-240)", () => {
  const eliminated = [
    { record_id: 7, name: "Aço X", class_name: "Metais", stage_position: 0, reason: "Densidade ≤ 3", missing_data: false },
    { record_id: 8, name: "Cerâmica Y", class_name: "Cerâmicas", stage_position: 0, reason: "Módulo ≥ 60", missing_data: true },
    { record_id: 9, name: "Liga Z", class_name: "Metais", stage_position: 0, reason: "Densidade ≤ 3", missing_data: false },
  ];

  it("agrupa pelo passo do funil, na ordem do servidor, e diz quem caiu por falta de dado", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ResultsView result={makeResult({ eliminated })} initialTab="eliminados" />,
    );
    const section = container.querySelector("#reprovados") as HTMLElement;
    const summaries = [...section.querySelectorAll("summary")].map((s) => s.textContent);
    expect(summaries[0]).toContain("Densidade ≤ 3");
    expect(summaries[0]).toContain(ptBR.selection.whyOutCount(2));
    expect(summaries[1]).toContain(ptBR.selection.whyOutMissingCount(1));

    await user.click(within(section).getByText("Módulo ≥ 60"));
    const link = within(section).getByRole("link", { name: "Cerâmica Y" });
    expect(link.getAttribute("href")).toBe("/app/materiais/8");
    expect(within(section).getByText(ptBR.selection.whyOutMissing)).toBeTruthy();
    expect(describeViolations(await findA11yViolations(container))).toBe("");
  });

  it("diz que ninguém caiu, em vez de uma lista vazia", () => {
    render(<ResultsView result={makeResult({ eliminated: [] })} initialTab="eliminados" />);
    expect(screen.getByText(ptBR.selection.whyOutNone)).toBeTruthy();
  });

  it("num estudo de processos o nome não vira link para a ficha de material", () => {
    const { container } = render(
      <ResultsView
        result={makeResult({ universe: "process", eliminated })}
        initialTab="eliminados"
      />,
    );
    const section = container.querySelector("#reprovados") as HTMLElement;
    expect(within(section).queryAllByRole("link", { hidden: true })).toHaveLength(0);
  });
});

describe("ResultsView: o estudo segue para Dimensionar, Custo e Eco (D-270)", () => {
  it("cada link leva os candidatos na ordem do resultado, e Dimensionar leva o índice", () => {
    render(<ResultsView result={makeResult()} />);

    const solver = new URL(
      screen.getByRole("link", { name: ptBR.selection.continueSolver }).getAttribute("href")!,
      "http://x",
    );
    expect(solver.pathname).toBe("/app/dimensionar");
    expect(solver.searchParams.get("materiais")).toBe("1,2");
    expect(solver.searchParams.get("indice")).toBe("modulo_young / densidade");
    expect(solver.searchParams.get("origem")).toBe("selecao");

    expect(screen.getByRole("link", { name: ptBR.selection.continueCost })).toHaveAttribute(
      "href",
      "/app/custo?material=1&comparar=2&origem=selecao",
    );
    expect(screen.getByRole("link", { name: ptBR.selection.continueEco })).toHaveAttribute(
      "href",
      "/app/eco?modo=compare&materiais=1,2&origem=selecao",
    );
  });

  it("um resultado de processos não oferece as calculadoras de material", () => {
    render(<ResultsView result={makeResult({ universe: "process" })} />);
    expect(screen.queryByRole("link", { name: ptBR.selection.continueSolver })).not.toBeInTheDocument();
    // D-278: it still goes from the map to the report.
    const steps = screen.getByRole("navigation", { name: ptBR.selection.nextSteps.title });
    expect(within(steps).getAllByRole("listitem").map((li) => li.dataset.step)).toEqual(["mapa", "laudo"]);
  });
});

describe("ResultsView: próximos passos (D-278)", () => {
  const n = ptBR.selection.nextSteps;

  it("mostra o caminho na ordem do método, e o laudo pede o estudo salvo", async () => {
    window.localStorage.clear();
    const { container } = render(<ResultsView result={makeResult()} />);
    const steps = screen.getByRole("navigation", { name: n.title });
    expect(within(steps).getAllByRole("listitem").map((li) => li.dataset.step)).toEqual([
      "mapa",
      "dimensionar",
      "custo",
      "eco",
      "laudo",
    ]);
    expect(within(steps).getByRole("link", { name: /Ver no mapa/ }).getAttribute("href")).toContain("/app/mapas");
    expect(within(steps).queryByRole("link", { name: /Laudo/ })).not.toBeInTheDocument();
    expect(within(steps).getByText(n.reportNeedsSave)).toBeInTheDocument();

    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);
  });

  it("com o estudo salvo, o laudo abre para ele", () => {
    render(<ResultsView result={makeResult()} reportStudyId={42} />);
    const steps = screen.getByRole("navigation", { name: n.title });
    expect(within(steps).getByRole("link", { name: /Laudo/ })).toHaveAttribute(
      "href",
      "/app/selecao/laudo?estudo=42",
    );
    expect(within(steps).queryByText(n.reportNeedsSave)).not.toBeInTheDocument();
  });

  it("marca o passo aberto, neste aparelho, para estes candidatos", async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    const { unmount } = render(<ResultsView result={makeResult()} />);
    const steps = screen.getByRole("navigation", { name: n.title });
    const solver = within(steps).getByRole("link", { name: /Dimensionar/ });
    solver.addEventListener("click", (e) => e.preventDefault());
    expect(within(steps).queryByText(n.opened)).not.toBeInTheDocument();

    await user.click(solver);
    const item = steps.querySelector('[data-step="dimensionar"]') as HTMLElement;
    expect(within(item).getByText(n.opened)).toBeInTheDocument();

    unmount();
    render(<ResultsView result={makeResult()} />);
    const again = screen.getByRole("navigation", { name: n.title });
    expect(within(again.querySelector('[data-step="dimensionar"]') as HTMLElement).getByText(n.opened)).toBeInTheDocument();
    expect(within(again.querySelector('[data-step="mapa"]') as HTMLElement).queryByText(n.opened)).not.toBeInTheDocument();
  });
});

describe("ResultsView: a pergunta de uma linha (D-279)", () => {
  const o = ptBR.selection.outcome;

  it("pergunta no fim, envia o número sem nome e agradece uma vez por resultado", async () => {
    window.localStorage.clear();
    trackUsage.mockClear();
    const user = userEvent.setup();
    const { unmount, container } = render(<ResultsView result={makeResult()} />);
    const group = screen.getByRole("group", { name: o.question });
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);

    await user.click(within(group).getByRole("button", { name: o.partly }));
    expect(trackUsage).toHaveBeenCalledWith("answer", "selecao", 0.5);
    expect(screen.getByRole("status")).toHaveTextContent(o.thanks);
    expect(screen.queryByRole("group", { name: o.question })).not.toBeInTheDocument();

    unmount();
    render(<ResultsView result={makeResult()} />);
    expect(screen.queryByRole("group", { name: o.question })).not.toBeInTheDocument();
    expect(trackUsage).toHaveBeenCalledTimes(1);
  });
});

describe("ResultsView: classificação longa por partes (D-280, C5)", () => {
  it("desenha 100 linhas e oferece o resto", async () => {
    const many = Array.from({ length: 150 }, (_, i) => ({
      record_id: i + 1,
      name: `Liga ${i + 1}`,
      class_name: "Metais",
      index_value: 150 - i,
      score: null,
      rank: i + 1,
    }));
    const user = userEvent.setup();
    const { container } = render(
      <ResultsView result={makeResult({ candidates: many, index: null })} initialTab="ranking" />,
    );
    const table = block(container, "candidatos");
    expect(within(table).getAllByRole("row")).toHaveLength(101); // header + 100
    expect(within(table).getByText(ptBR.ui.rowsShown(100, 150))).toBeInTheDocument();
    await user.click(within(table).getByRole("button", { name: ptBR.ui.showMore(50) }));
    expect(within(table).getAllByRole("row")).toHaveLength(151);
    expect(within(table).queryByText(ptBR.ui.rowsShown(100, 150))).not.toBeInTheDocument();
  });
});
