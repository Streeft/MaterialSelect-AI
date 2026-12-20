import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, waitFor, within } from "@testing-library/react";
// See the note in components/layout/layout.test.tsx: MWC button roles live
// inside a shadow root, invisible to plain @testing-library/react queries.
import { screen } from "shadow-dom-testing-library";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnnouncerProvider } from "@/components/ui/Announcer";
import { SnackbarProvider } from "@/components/ui/Snackbar";
import type { ReactNode } from "react";
import { ptBR } from "@/lib/i18n";
import { draftKey, parseDraft, serializeDraft, type DraftData } from "@/lib/selectionDraft";
import { flowText } from "@/lib/i18n-flow";
import type {
  PerformanceIndex,
  PlanRequest,
  ProjectPlan,
  ProcessAttribute,
  PropertyDefinition,
  RunDiff,
  RunDiffRequest,
  RunRequest,
  RunResult,
  StudyIn,
  StudyTemplate,
  WeightBudget,
  WeightsPreview,
  WeightsPreviewRequest,
} from "@/lib/types";
import { allowLoadedRunner } from "@/lib/testing/loadedRunner";
import { wizardText } from "@/lib/i18n-selection-wizard";
import { planText } from "@/lib/i18n-plan";
import { writePlanDraft } from "@/lib/selection/planDraft";
import { makeComponent, makePlan } from "@/lib/testing/planFixtures";

// Long, CPU-bound jsdom walks: see lib/testing/loadedRunner.ts.
allowLoadedRunner();

const t = ptBR.selection;

const runSelection = vi.fn<(payload: RunRequest) => Promise<RunResult>>();
const getStudy = vi.fn<(id: number) => Promise<unknown>>();
const createStudy = vi.fn<(payload: StudyIn) => Promise<null>>();
const listProcessAttributes = vi.fn<() => Promise<ProcessAttribute[]>>();
const previewWeights = vi.fn<(payload: WeightsPreviewRequest) => Promise<WeightsPreview>>();
const listStudyTemplates = vi.fn<() => Promise<StudyTemplate[]>>();
const previewFunnel = vi.fn<(payload: RunRequest) => Promise<unknown>>();
const diffRuns = vi.fn<(payload: RunDiffRequest) => Promise<RunDiff>>();
const planProject = vi.fn<(payload: PlanRequest, signal?: AbortSignal) => Promise<ProjectPlan>>();
/** D-225: the assistant is off in every test but the ones that say otherwise. */
let aiEnabled = false;

/** A budget that closes: every row sound, `can_run` true — the backend's answer
 * to any well-formed set of criteria, unless a test says otherwise. */
function closedPreview(payload: WeightsPreviewRequest, budget: Partial<WeightBudget> = {}): WeightsPreview {
  return {
    budget: {
      limit: 1,
      tolerance: 0.001,
      total: 1,
      remaining: 0,
      excess: 0,
      status: "complete",
      rows: payload.criteria.map((c, position) => ({
        position,
        key: c.key || null,
        weight: c.weight,
        share: null,
        share_percent: null,
        issue: c.weight === null ? "missing_weight" : null,
      })),
      suggestion: null,
      can_run: true,
      ...budget,
    },
    method: payload.method,
    top: [],
    initial_count: 12,
    candidate_count: 12,
    ranked_count: 0,
    constraints_applied: false,
    renormalized: false,
    unavailable_reason: "no_criteria",
    unavailable_message: "Escolha um critério.",
  };
}
let propertiesMock: PropertyDefinition[] = [];
// D-139: the draft is kept per account.
let currentUser = { id: 7, email: "a@x.br", name: "Ana", avatar_url: null, project_id: 1 };
const listPerformanceIndices = vi.fn<() => Promise<PerformanceIndex[]>>();

const density: PropertyDefinition = {
  display_unit: null,
  id: 1,
  name: "Densidade",
  slug: "densidade",
  symbol: "ρ",
  description: null,
  category: "FISICA",
  physical_dimension: "[mass] / [length] ** 3",
  canonical_unit: "kg/m**3",
  accepted_units: ["kg/m**3"],
  is_interval: false,
  better_direction: "LOWER",
  allows_log_scale: true,
  value_count: 10,
};

// The wizard is the screen, not the network. Everything the page asks the API
// for is stubbed; only `runSelection` carries a story, because the candidate
// counter and the results step are what this file is about. It forwards its
// payload (unlike a bare stub) so the method-selector tests below can assert
// on what the wizard actually built.
vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {},
  getCurrentUser: () => Promise.resolve(currentUser),
  runSelection: (payload: RunRequest) => runSelection(payload),
  // D-210: the live funnel has its own light endpoint. It answers here with the
  // same story `runSelection` tells, constraints only, so the counter, the pane
  // and the run read one source in every test.
  previewFunnel: (payload: RunRequest) => previewFunnel(payload),
  listStudyTemplates: () => listStudyTemplates(),
  diffRuns: (payload: RunDiffRequest) => diffRuns(payload),
  describeExpression: () => Promise.reject(new Error("sem descrição nos testes")),
  previewWeights: (payload: WeightsPreviewRequest) => previewWeights(payload),
  listProperties: () => Promise.resolve(propertiesMock),
  listClasses: () => Promise.resolve([]),
  listProcesses: () => Promise.resolve([]),
  listProcessClasses: () => Promise.resolve([]),
  listProcessAttributes: () => listProcessAttributes(),
  listOrdinalProperties: () => Promise.resolve([]),
  listPerformanceIndices: () => listPerformanceIndices(),
  listStudies: () => Promise.resolve([]),
  listMaterials: () =>
    Promise.resolve([
      { id: 1, name: "Aço 1020", class_name: "Metais", class_slug: "metais" },
      { id: 2, name: "Alumínio 6061", class_name: "Metais", class_slug: "metais" },
    ]),
  getStudy: (id: number) => getStudy(id),
  createStudy: (payload: StudyIn) => createStudy(payload),
  deleteStudy: () => Promise.resolve(),
  runStudy: () => Promise.resolve(null),
  evaluateIndex: () => Promise.resolve({ dimension: "dimensionless" }),
  getAIStatus: () => Promise.resolve({ enabled: aiEnabled, simulated: true, provider: "mock", disclaimer: "x" }),
  planProject: (payload: PlanRequest, signal?: AbortSignal) => planProject(payload, signal),
  runPlan: () => Promise.reject(new Error("not used")),
  explainStudy: () => Promise.resolve(null),
  opensInBrowser: () => true,
  studyExportUrl: () => "#",
  studyFileUrl: () => "#",
  studyLaudoUrl: () => "#",
}));

const searchParams = new URLSearchParams();
// PageHeader reads its section from the current route (Task 1) — the mock
// needs a real pathname so `sectionForPath` doesn't crash on `null`.
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
  usePathname: () => "/app/selecao",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

function result(overrides: Partial<RunResult> = {}): RunResult {
  return {
    universe: "material",
    initial_count: 12,
    combinator: "AND",
    final_count: 5,
    funnel: [],
    stages: [],
    candidates: [],
    index: null,
    ranking: null,
    winner: {
      kind: "none",
      names: [],
      reason: "no_objective",
      score: null,
      method: null,
      contributions: [],
      index_value: null,
      value: null,
      maximize: null,
    },
    ...overrides,
  };
}

/** A step of the Stepper itself — the action bar may carry a button with the
 * same name (its "next" action), so the query is scoped to the steps nav. */
function stepButton(label: string) {
  const nav = screen.getByRole("navigation", { name: ptBR.ui.steps });
  return within(nav).getByRole("button", { name: new RegExp(label, "i") });
}

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>
      <SnackbarProvider><AnnouncerProvider>{node}</AnnouncerProvider></SnackbarProvider>
    </QueryClientProvider>;
}

// Imported after the mocks so the page picks them up.
const { default: SelectionPage } = await import("./page");

beforeEach(() => {
  runSelection.mockReset();
  runSelection.mockResolvedValue(result());
  getStudy.mockReset();
  getStudy.mockResolvedValue(null);
  createStudy.mockReset();
  createStudy.mockResolvedValue(null);
  previewWeights.mockReset();
  previewWeights.mockImplementation(async (payload) => closedPreview(payload));
  listProcessAttributes.mockResolvedValue([]);
  propertiesMock = [density];
  listPerformanceIndices.mockResolvedValue([]);
  previewFunnel.mockReset();
  previewFunnel.mockImplementation((payload) =>
    runSelection({ universe: payload.universe, stages: payload.stages, index: null, ranking: null }),
  );
  listStudyTemplates.mockReset();
  listStudyTemplates.mockResolvedValue([]);
  diffRuns.mockReset();
  planProject.mockReset();
  aiEnabled = false;
  for (const key of [...searchParams.keys()]) searchParams.delete(key);
  window.history.replaceState(null, "", "/app/selecao");
  window.localStorage.clear();
  currentUser = { id: 7, email: "a@x.br", name: "Ana", avatar_url: null, project_id: 1 };
});

/** Run, once the weight check has answered (D-87): the button waits for it. */
async function clickRun(user: ReturnType<typeof userEvent.setup>) {
  // D-88: Run lives on the last input step, Restrições.
  if (!screen.queryByShadowRole("button", { name: t.run })) {
    await user.click(stepButton(t.stepConstraints));
  }
  await waitFor(() => expect(screen.getByShadowRole("button", { name: t.run })).toBeEnabled());
  await user.click(screen.getByShadowRole("button", { name: t.run }));
}

describe("assistente de seleção", () => {
  it("keeps the candidate count on screen after leaving the constraints step", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    // The count is the one number the whole method turns on. It used to exist
    // only next to the constraint editor and vanish the moment anyone moved on.
    // D-186: the funnel pane repeats the number, so the counter is read in its bar.
    const bar = () => within(screen.getByShadowRole("group", { name: t.actionBar }));
    await waitFor(() => expect(bar().getByText("5")).toBeInTheDocument());

    await user.click(stepButton(t.stepObjective));
    expect(bar().getByText("5")).toBeInTheDocument();
    expect(bar().getByText(`${t.of} 12`)).toBeInTheDocument();
  });

  it("refuses the results step, in words, until a selection has been run", async () => {
    render(wrap(<SelectionPage />));

    const results = await screen.findByShadowRole("button", {
      name: new RegExp(t.stepResults, "i"),
    });
    expect(results).toBeDisabled();
    expect(results).toHaveTextContent(t.blockedResults);
  });

  it("opens the results step once the run answers, and stops refusing it", async () => {
    const user = userEvent.setup();
    runSelection.mockResolvedValue(result({ final_count: 2 }));
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await clickRun(user);

    // The winner card is the first thing the results screen renders (D-85);
    // this run has no objective, so it says honestly that nobody won.
    await waitFor(() =>
      expect(screen.getByShadowRole("heading", { name: t.winnerNoneTitle })).toBeInTheDocument(),
    );
    expect(
      screen.getByShadowRole("button", { name: new RegExp(t.stepResults, "i") }),
    ).not.toBeDisabled();
  });

  it("says why the study cannot be saved instead of showing a dead button", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await clickRun(user);

    await waitFor(() =>
      expect(screen.getByShadowRole("button", { name: t.saveStudy })).toBeDisabled(),
    );
    expect(screen.getByText(t.saveNeedsName)).toBeInTheDocument();
  });
});

describe("notas do estudo (D-122)", () => {
  it("saves the study's note and each stage's note, trimmed, with the study", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.type(screen.getByLabelText(t.studyName), "Haste com notas");
    await user.type(screen.getByLabelText(flowText.notes.studyLabel), "  Aula 3, exercício 4  ");
    await user.click(stepButton(t.stepObjective));
    await clickRun(user);
    await waitFor(() =>
      expect(screen.getByShadowRole("button", { name: t.saveStudy })).toBeEnabled(),
    );
    await user.click(screen.getByShadowRole("button", { name: t.saveStudy }));

    await waitFor(() => expect(createStudy).toHaveBeenCalled());
    const sent = createStudy.mock.calls[0]![0];
    expect(sent.notes).toBe("Aula 3, exercício 4");
    // a stage nobody wrote a note on is null on the wire, never ""
    expect(sent.stages?.[0]?.notes).toBeNull();
  });

  it("o resultado mostra o Exportar desligado com o motivo, e ligado depois de salvar (D-269)", async () => {
    const user = userEvent.setup();
    createStudy.mockResolvedValueOnce({ id: 42 } as never);
    render(wrap(<SelectionPage />));

    await user.type(screen.getByLabelText(t.studyName), "Haste exportável");
    await user.click(stepButton(t.stepObjective));
    await clickRun(user);
    expect(await screen.findByText(t.exportNeedsSave)).toBeInTheDocument();
    expect(screen.getByShadowRole("button", { name: ptBR.exports.title })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(screen.getByShadowRole("button", { name: t.saveStudy }));
    await waitFor(() => expect(screen.queryByText(t.exportNeedsSave)).not.toBeInTheDocument());
    expect(screen.getByShadowRole("button", { name: ptBR.exports.title })).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("reopens a saved study with its note and its stage's note in place", async () => {
    getStudy.mockResolvedValue({
      id: 3,
      name: "Estudo salvo",
      description: null,
      function_text: null,
      objective_text: null,
      free_variables: [],
      universe: "material",
      combinator: "AND",
      constraints: [],
      stages: [
        {
          position: 0,
          kind: "limit",
          label: "Rigidez",
          enabled: true,
          root_group: { operator: "AND", constraints: [], groups: [] },
          class_slugs: [],
          process_slugs: [],
          process_class_slugs: [],
          material_class_slugs: [],
          chart: null,
          include_descendants: true,
          notes: "E vem do enunciado",
        },
      ],
      index: null,
      normalization: "minmax",
      method: "weighted_sum",
      criteria: [],
      notes: "Nota do estudo salvo",
      created_at: "2026-10-14T00:00:00Z",
    });
    searchParams.set("estudo", "3");
    render(wrap(<SelectionPage />));
    await waitFor(() => expect(getStudy).toHaveBeenCalledWith(3));
    // reopening lands on the constraints step, where the stage's note lives
    expect(await screen.findByDisplayValue("E vem do enunciado")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(stepButton(t.stepFunction));
    expect(await screen.findByDisplayValue("Nota do estudo salvo")).toBeInTheDocument();
  });

  it("sends null, not an empty string, when the study has no note", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.type(screen.getByLabelText(t.studyName), "Sem nota");
    await user.click(stepButton(t.stepObjective));
    await clickRun(user);
    await waitFor(() =>
      expect(screen.getByShadowRole("button", { name: t.saveStudy })).toBeEnabled(),
    );
    await user.click(screen.getByShadowRole("button", { name: t.saveStudy }));
    await waitFor(() => expect(createStudy).toHaveBeenCalled());
    expect(createStudy.mock.calls[0]![0].notes).toBeNull();
  });
});

describe("foco e anúncio (D-146)", () => {
  it("moves focus to the step title when the reader changes step, and not on first render", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    expect(document.activeElement).toBe(document.body);
    await user.click(screen.getByShadowRole("button", { name: t.nextStep(t.stepObjective) }));
    const title = screen.getByShadowRole("heading", { name: t.stepTitle(2, 4, t.stepObjective) });
    expect(document.activeElement).toBe(title);
  });

  it("says that the ranking is ready through the live region", async () => {
    const user = userEvent.setup();
    runSelection.mockResolvedValue(result({ final_count: 2 }));
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await clickRun(user);
    await waitFor(() => expect(screen.getAllByRole("status").some((r) => r.textContent === t.announceReady)).toBe(true));
  });
});

describe("navegação guiada (D-85)", () => {
  it("names the next step, goes back with Voltar, and offers the home page from step 1", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    expect(screen.getByShadowRole("link", { name: t.backToHome })).toHaveAttribute("href", "/app");
    // D-88: Objetivo is step 2, Restrições step 3.
    await user.click(screen.getByShadowRole("button", { name: t.nextStep(t.stepObjective) }));
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");
    expect(window.location.search).toContain("etapa=objetivo");
    await user.click(screen.getByShadowRole("button", { name: t.nextStep(t.stepConstraints) }));
    expect(stepButton(t.stepConstraints)).toHaveAttribute("aria-current", "step");
    // Run is on the last input step.
    expect(screen.getByShadowRole("button", { name: t.run })).toBeInTheDocument();

    await user.click(screen.getByShadowRole("button", { name: t.back }));
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");

    await user.click(screen.getByShadowRole("button", { name: t.back }));
    expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step");
  });

  it("ignores an ?etapa= that only exists on the object prototype (C5)", () => {
    searchParams.set("etapa", "toString");
    render(wrap(<SelectionPage />));
    expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step");
  });

  it("follows the browser's Back button to the previous step", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(screen.getByShadowRole("button", { name: t.nextStep(t.stepObjective) }));
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");

    window.history.pushState(null, "", "/app/selecao?etapa=funcao");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() =>
      expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step"),
    );
  });

  it("summarizes what each step holds under its name", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.type(screen.getByShadowRole("textbox", { name: t.functionText }), "viga em flexão");
    expect(stepButton(t.stepFunction)).toHaveTextContent("viga em flexão");
  });

  it("é um documento: o nome é o título, e as propriedades levam ao passo (D-221)", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    const title = screen.getByRole("textbox", { name: t.studyName });
    expect(title).toHaveAttribute("placeholder", wizardText.doc.untitled);
    expect(screen.getByRole("heading", { level: 1 })).toContainElement(title);
    await user.type(title, "Viga de bicicleta");
    expect(title).toHaveValue("Viga de bicicleta");

    expect(screen.getByRole("button", { name: wizardText.doc.noLimits })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: wizardText.doc.noLimits }));
    expect(stepButton(t.stepConstraints)).toHaveAttribute("aria-current", "step");
  });
});

describe("opções avançadas (D-85)", () => {
  it("keeps a non-default method visible with the section closed", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));

    const details = screen.getByText(ptBR.ui.advancedOptions).closest("details")!;
    expect(details.open).toBe(false);
    await user.click(screen.getByText(ptBR.ui.advancedOptions));
    await user.click(screen.getByShadowRole("button", { name: t.methodTopsis }));
    await user.click(screen.getByText(ptBR.ui.advancedOptions));
    expect(details.open).toBe(false);
    expect(screen.getByText(t.methodInUse(t.methodTopsis))).toBeInTheDocument();
  });

  it("starts the constraints step with one row and no stage chrome", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepConstraints));

    expect(screen.queryByShadowRole("textbox", { name: ptBR.selection.stageLabel })).not.toBeInTheDocument();
    expect(screen.queryByShadowRole("button", { name: `+ ${t.stageAddTree}` })).not.toBeVisible();
  });
});

describe("objetivo em blocos (D-85)", () => {
  it("locks criteria until the index is confirmed, then folds the index with Alterar", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));

    expect(screen.getByText(t.indexLockedReason)).toBeInTheDocument();
    expect(screen.queryByShadowRole("button", { name: t.addCriterion })).not.toBeInTheDocument();

    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    expect(screen.getByText(t.noIndexChosen)).toBeInTheDocument();
    expect(screen.getByShadowRole("button", { name: t.addCriterion })).toBeInTheDocument();

    await user.click(screen.getByShadowRole("button", { name: ptBR.ui.change }));
    expect(screen.getByShadowRole("button", { name: t.continueToCriteria })).toBeInTheDocument();
  });
});

describe("critério sem repetição (D-85)", () => {
  it("does not offer a key another row already uses", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getByRole("combobox", { name: t.criterion }), density.name);
    await user.keyboard("{Enter}");

    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    const [, second] = screen.getAllByRole("combobox", { name: t.criterion });
    await user.click(second!);
    expect(screen.getByText(ptBR.ui.comboboxNoMatch(""))).toBeInTheDocument();
  });
});

describe("método de ranking", () => {
  it("hides normalization for TOPSIS/PROMETHEE, an option that has no effect on either", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByText(ptBR.ui.advancedOptions));
    expect(screen.getByShadowRole("combobox", { name: t.normalization })).toBeInTheDocument();

    await user.click(screen.getByShadowRole("button", { name: t.methodTopsis }));
    expect(screen.queryByShadowRole("combobox", { name: t.normalization })).not.toBeInTheDocument();
    expect(screen.getByText(t.methodHint)).toBeInTheDocument();

    await user.click(screen.getByShadowRole("button", { name: t.methodWeightedSum }));
    expect(screen.getByShadowRole("combobox", { name: t.normalization })).toBeInTheDocument();
  });

  it("sends the chosen method on the run request", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getByRole("combobox", { name: t.criterion }), density.name);
    await user.keyboard("{Enter}");
    await user.click(screen.getByText(ptBR.ui.advancedOptions));
    await user.click(screen.getByShadowRole("button", { name: t.methodPromethee }));
    await clickRun(user);

    await waitFor(() => expect(runSelection).toHaveBeenCalled());
    expect(runSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        ranking: expect.objectContaining({
          method: "promethee",
          criteria: [expect.objectContaining({ key: density.slug })],
        }),
      }),
    );
  });
});

// --- D-84: a process study ranks by its numeric attributes -------------------

function attribute(overrides: Partial<ProcessAttribute>): ProcessAttribute {
  return {
    id: 1,
    name: "Lote econômico",
    slug: "lote-economico",
    symbol: null,
    description: null,
    kind: "ESCALAR",
    variable: "lote_economico",
    physical_dimension: "dimensionless",
    canonical_unit: "dimensionless",
    accepted_units: ["dimensionless"],
    allowed_labels: [],
    better_direction: "LOWER",
    ...overrides,
  };
}

const beamIndex: PerformanceIndex = {
  id: 1,
  name: "Viga leve e rígida",
  slug: "viga-leve-rigidez",
  expression: "modulo_young ** 0.5 / densidade",
  goal: "maximize",
  description: null,
  assumptions: null,
  dimension: null,
  is_demo: true,
};

describe("estudo de processos", () => {
  it("offers the numeric process attributes as criteria, never a discrete one", async () => {
    const user = userEvent.setup();
    searchParams.set("universo", "process");
    listProcessAttributes.mockResolvedValue([
      attribute({}),
      attribute({ id: 2, name: "Faixa de massa", slug: "faixa-massa", kind: "ENVELOPE", variable: "faixa_massa" }),
      attribute({
        id: 3,
        name: "Forma",
        slug: "forma",
        kind: "DISCRETO",
        variable: "forma",
        canonical_unit: null,
        accepted_units: [],
        allowed_labels: ["Oco 3D"],
      }),
    ]);
    listPerformanceIndices.mockResolvedValue([beamIndex]);
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    // The objective step is there — not the old "cannot rank" notice.
    expect(screen.getAllByText(t.processIndexNote).length).toBeGreaterThan(0);
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));

    await waitFor(() => expect(listProcessAttributes).toHaveBeenCalled());
    await user.click(screen.getByRole("combobox", { name: t.criterion }));
    const list = await screen.findByRole("listbox");
    await waitFor(() =>
      expect(within(list).getByRole("option", { name: "Lote econômico" })).toBeInTheDocument(),
    );
    expect(within(list).getByRole("option", { name: "Faixa de massa" })).toBeInTheDocument();
    expect(within(list).queryByRole("option", { name: "Forma" })).not.toBeInTheDocument();
    expect(within(list).queryByRole("option", { name: density.name })).not.toBeInTheDocument();

    // Catalogue indices are written over material properties: not offered.
    expect(screen.queryByText(beamIndex.name)).not.toBeInTheDocument();
  });

  it("sends a process-attribute criterion on the run", async () => {
    const user = userEvent.setup();
    searchParams.set("universo", "process");
    listProcessAttributes.mockResolvedValue([attribute({})]);
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await waitFor(() => expect(listProcessAttributes).toHaveBeenCalled());
    await user.type(screen.getByRole("combobox", { name: t.criterion }), "lote");
    await user.keyboard("{Enter}");
    await clickRun(user);

    await waitFor(() =>
      expect(runSelection).toHaveBeenCalledWith(
        expect.objectContaining({
          universe: "process",
          ranking: expect.objectContaining({
            criteria: [expect.objectContaining({ key: "lote-economico" })],
          }),
        }),
      ),
    );
  });

  it("clears the objective when the universe changes, since its keys would be refused", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    expect(screen.getByRole("combobox", { name: t.criterion })).toBeInTheDocument();

    // The universe lives in step 1's advanced options since D-85.
    await user.click(stepButton(t.stepFunction));
    await user.click(screen.getByText(ptBR.ui.advancedOptions));
    await user.click(screen.getByShadowRole("button", { name: t.universeProcess }));
    await user.click(stepButton(t.stepObjective));

    expect(screen.queryByRole("combobox", { name: t.criterion })).not.toBeInTheDocument();
  });
});

describe("exemplo em um clique (D-85)", () => {
  const prop = (slug: string, name: string): PropertyDefinition => ({ ...density, slug, name });

  it("loads the bicycle beam, and Desfazer puts back what was there", async () => {
    const user = userEvent.setup();
    propertiesMock = [
      density,
      prop("modulo_young", "Módulo de Young"),
      prop("limite_escoamento", "Limite de escoamento"),
      prop("temp_max_servico", "Temperatura máxima de serviço"),
    ];
    listPerformanceIndices.mockResolvedValue([beamIndex]);
    render(wrap(<SelectionPage />));

    const nameField = screen.getByShadowRole("textbox", { name: t.studyName });
    await user.type(nameField, "Meu estudo");
    await waitFor(() => expect(screen.getByShadowRole("button", { name: t.loadExample })).toBeEnabled());
    await user.click(screen.getByShadowRole("button", { name: t.loadExample }));

    expect(screen.getByText(t.exampleLoaded)).toBeInTheDocument();
    expect(nameField).toHaveValue("Viga leve de bicicleta (exemplo)");
    expect(stepButton(t.stepObjective)).toHaveTextContent(beamIndex.name);
    expect(stepButton(t.stepConstraints)).toHaveTextContent("3 limites");

    await user.click(screen.getByShadowRole("button", { name: t.exampleUndo }));
    expect(nameField).toHaveValue("Meu estudo");
    expect(stepButton(t.stepConstraints)).not.toHaveTextContent("3 restrições");
  });

  it("waits for the catalogue before checking the example against it (D-236b)", async () => {
    // Before the lists arrive, every slug would read as missing: the button waits.
    listPerformanceIndices.mockReturnValue(new Promise(() => {}));
    render(wrap(<SelectionPage />));
    await waitFor(() => expect(listPerformanceIndices).toHaveBeenCalled());
    expect(screen.getByShadowRole("button", { name: t.loadExample })).toBeDisabled();
    expect(screen.queryByText(/Não foi possível carregar o exemplo/)).toBeNull();
  });

  it("refuses to load half an example, naming what the catalogue lacks", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await waitFor(() => expect(screen.getByShadowRole("button", { name: t.loadExample })).toBeEnabled());
    await user.click(screen.getByShadowRole("button", { name: t.loadExample }));

    expect(screen.getByText(/Não foi possível carregar o exemplo/)).toHaveTextContent("viga-leve-rigidez");
    expect(screen.getByShadowRole("textbox", { name: t.studyName })).toHaveValue("");
  });
});

// --- D-87: the weights close at 1 before a run --------------------------------

describe("pesos com limite 1", () => {
  async function twoCriteria(user: ReturnType<typeof userEvent.setup>) {
    propertiesMock = [density, { ...density, id: 2, name: "Módulo de Young", slug: "modulo_young" }];
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getAllByRole("combobox", { name: t.criterion })[0]!, "Densidade");
    await user.keyboard("{Enter}");
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getAllByRole("combobox", { name: t.criterion })[1]!, "Módulo");
    await user.keyboard("{Enter}");
  }

  it("starts the second criterion blank, so the total does not silently reach 2", async () => {
    const user = userEvent.setup();
    await twoCriteria(user);
    const weights = screen.getAllByShadowLabelText(t.weight) as HTMLInputElement[];
    expect(weights.map((w) => w.value)).toEqual(["1", ""]);
    // Debounced: the latest call is the one that carries both rows.
    await waitFor(() =>
      expect(previewWeights.mock.calls.at(-1)?.[0].criteria.map((c) => c.weight)).toEqual([
        1,
        null,
      ]),
    );
  });

  it("blocks Run with the reason, and the suggestion closes the total", async () => {
    previewWeights.mockImplementation(async (payload) =>
      payload.criteria.some((c) => c.weight === null)
        ? closedPreview(payload, {
            status: "incomplete",
            can_run: false,
            suggestion: { kind: "split_equally", weights: [0.5, 0.5] },
          })
        : closedPreview(payload),
    );
    const user = userEvent.setup();
    await twoCriteria(user);

    // D-88: on Objetivo it warns and lets the reader move on…
    expect(
      await screen.findByText(t.weights.notBlocking(t.weights.issues.missing_weight)),
    ).toBeInTheDocument();
    expect(
      screen.getByShadowRole("button", { name: t.nextStep(t.stepConstraints) }),
    ).toBeEnabled();
    // …and Run, on Restrições, waits with the reason and a way back.
    await user.click(stepButton(t.stepConstraints));
    await screen.findByText(t.weights.issues.missing_weight, { selector: "#executar-motivo" });
    expect(screen.getByShadowRole("button", { name: t.run })).toBeDisabled();
    await user.click(screen.getByShadowRole("button", { name: t.weights.fixWeights }));
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");

    await user.click(await screen.findByShadowRole("button", { name: t.weights.suggest.split_equally }));
    const weights = screen.getAllByShadowLabelText(t.weight) as HTMLInputElement[];
    expect(weights.map((w) => w.value)).toEqual(["0,5", "0,5"]);

    await clickRun(user);
    await waitFor(() => expect(runSelection).toHaveBeenCalled());
    const ranking = runSelection.mock.calls.at(-1)![0].ranking;
    expect(ranking?.criteria.map((c) => c.weight)).toEqual([0.5, 0.5]);
  });

  it("undoes a suggestion", async () => {
    previewWeights.mockImplementation(async (payload) =>
      closedPreview(payload, {
        status: "incomplete",
        can_run: false,
        suggestion: { kind: "split_equally", weights: [0.5, 0.5] },
      }),
    );
    const user = userEvent.setup();
    await twoCriteria(user);
    await user.click(await screen.findByShadowRole("button", { name: t.weights.suggest.split_equally }));
    await user.click(screen.getByShadowRole("button", { name: t.weights.undo }));
    const weights = screen.getAllByShadowLabelText(t.weight) as HTMLInputElement[];
    expect(weights.map((w) => w.value)).toEqual(["1", ""]);
  });

  it("names a weight that is not a number", async () => {
    const user = userEvent.setup();
    await twoCriteria(user);
    const second = (screen.getAllByShadowLabelText(t.weight) as HTMLInputElement[])[1]!;
    await user.type(second, "abc");
    expect(await screen.findByText(t.weights.invalidNumber)).toBeInTheDocument();
  });

  it("fails open when the check cannot be made", async () => {
    previewWeights.mockRejectedValue(new Error("rede"));
    const user = userEvent.setup();
    await twoCriteria(user);
    await clickRun(user);
    await waitFor(() => expect(runSelection).toHaveBeenCalled());
    expect(screen.queryByText(t.weights.checking)).toBeNull();
  });
});

describe("rascunho salvo (D-139)", () => {
  const stored = (name: string, userId = 7) => {
    const data: DraftData = {
      name,
      functionText: "Viga de bicicleta",
      objectiveText: "",
      freeVariables: "",
      universe: "material",
      stages: [],
      indexMode: "none",
      customExpression: "",
      indexGoal: "maximize",
      indexConfirmed: false,
      criteria: [],
      method: "weighted_sum",
      normalization: "minmax",
      useAhp: false,
    };
    window.localStorage.setItem(draftKey(userId), serializeDraft("function", data));
  };

  it("keeps what the reader typed in this browser, per account, and says so", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.type(await screen.findByLabelText(t.studyName), "Haste leve");
    expect(await screen.findByText(t.draftSaved, {}, { timeout: 3000 })).toBeInTheDocument();

    const draft = parseDraft(window.localStorage.getItem(draftKey(7)));
    expect(draft?.data.name).toBe("Haste leve");
    expect(window.localStorage.getItem(draftKey(8))).toBeNull();
  });

  it("writes nothing while the wizard is untouched", async () => {
    render(wrap(<SelectionPage />));
    await screen.findByLabelText(t.studyName);
    await new Promise((r) => setTimeout(r, 1200));
    expect(window.localStorage.getItem(draftKey(7))).toBeNull();
    expect(screen.queryByText(t.draftSaved)).not.toBeInTheDocument();
  });

  it("offers a stored draft back, and Continuar puts it in the form", async () => {
    stored("Viga recuperada");
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(await screen.findByShadowRole("button", { name: t.draftContinue }));
    expect(screen.getByLabelText(t.studyName)).toHaveValue("Viga recuperada");
    expect(screen.queryByShadowRole("button", { name: t.draftContinue })).not.toBeInTheDocument();
  });

  it("Descartar removes the draft and leaves the form empty", async () => {
    stored("Para descartar");
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.click(await screen.findByShadowRole("button", { name: t.draftDiscard }));
    expect(window.localStorage.getItem(draftKey(7))).toBeNull();
    expect(screen.getByLabelText(t.studyName)).toHaveValue("");
  });

  it("never offers another account's draft", async () => {
    stored("Do colega", 8);
    render(wrap(<SelectionPage />));
    await screen.findByLabelText(t.studyName);
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.queryByShadowRole("button", { name: t.draftContinue })).not.toBeInTheDocument();
  });

  it("does not overwrite a waiting draft with the empty form", async () => {
    stored("Ainda não respondi");
    render(wrap(<SelectionPage />));
    await screen.findByShadowRole("button", { name: t.draftContinue });
    await new Promise((r) => setTimeout(r, 1200));
    expect(parseDraft(window.localStorage.getItem(draftKey(7)))?.data.name).toBe("Ainda não respondi");
  });

  it("hides the draft offer while a loaded example can still be undone (D-295)", async () => {
    stored("Rascunho antigo");
    propertiesMock = [
      density,
      { ...density, id: 2, slug: "modulo_young", name: "Módulo de Young" },
      { ...density, id: 3, slug: "limite_escoamento", name: "Limite de escoamento" },
      { ...density, id: 4, slug: "temp_max_servico", name: "Temperatura máxima de serviço" },
    ];
    listPerformanceIndices.mockResolvedValue([beamIndex]);
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await screen.findByShadowRole("button", { name: t.draftContinue });
    await waitFor(() => expect(screen.getByShadowRole("button", { name: t.loadExample })).toBeEnabled());
    await user.click(screen.getByShadowRole("button", { name: t.loadExample }));

    // One click on "Continuar" here would swap the example away: the offer waits.
    expect(screen.queryByShadowRole("button", { name: t.draftContinue })).not.toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 1200));
    expect(parseDraft(window.localStorage.getItem(draftKey(7)))?.data.name).toBe("Rascunho antigo");

    await user.click(screen.getByShadowRole("button", { name: t.exampleUndo }));
    expect(await screen.findByShadowRole("button", { name: t.draftContinue })).toBeInTheDocument();
  });

  it("clears the draft once the study is saved on the server", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    await user.type(await screen.findByLabelText(t.studyName), "Haste salva");
    await screen.findByText(t.draftSaved, {}, { timeout: 3000 });
    await user.click(stepButton(t.stepObjective));
    await clickRun(user);
    await waitFor(() => expect(screen.getByShadowRole("button", { name: t.saveStudy })).toBeEnabled());
    await user.click(screen.getByShadowRole("button", { name: t.saveStudy }));

    await waitFor(() => expect(createStudy).toHaveBeenCalled());
    await waitFor(() => expect(window.localStorage.getItem(draftKey(7))).toBeNull());
  });
});

describe("lista de materiais na Seleção (D-232)", () => {
  it("abre restrita aos materiais de ?materiais=, manda o estágio no funil e guarda no rascunho", async () => {
    searchParams.set("materiais", "1-2");
    render(wrap(<SelectionPage />));

    // Lands on the stages, with the list named by material and a limit stage after it.
    expect(await screen.findByText("Aço 1020")).toBeInTheDocument();
    expect(screen.getByText("Alumínio 6061")).toBeInTheDocument();
    expect(screen.getByText(t.stageListCount(2))).toBeInTheDocument();

    await waitFor(() =>
      expect(previewFunnel).toHaveBeenCalledWith(
        expect.objectContaining({
          universe: "material",
          stages: [
            expect.objectContaining({ kind: "list", material_ids: [1, 2] }),
            expect.objectContaining({ kind: "limit" }),
          ],
        }),
      ),
    );
    // The address keeps only where the reader is: Back does not rebuild the list.
    await waitFor(() => expect(window.location.search).toBe("?etapa=restricoes"));

    // The draft is where the list lives from here on.
    await waitFor(
      () => {
        const draft = parseDraft(window.localStorage.getItem(draftKey(7)));
        expect(draft?.data.stages[0]).toMatchObject({ kind: "list", materialIds: [1, 2] });
      },
      { timeout: 3000 },
    );
  });

  it("não vira estágio de lista quando o endereço não traz materiais válidos", async () => {
    searchParams.set("materiais", "abc");
    render(wrap(<SelectionPage />));
    await screen.findByLabelText(t.studyName);
    expect(screen.queryByText(t.stageKindList)).not.toBeInTheDocument();
  });
});

describe("assistente de projeto na Seleção (D-225)", () => {
  it("opens the draft 'Abrir na Seleção' wrote without asking, on the limits, and drops the marker", async () => {
    writePlanDraft(7, makeComponent());
    searchParams.set("rascunho", "assistente");
    searchParams.set("etapa", "restricoes");
    window.history.replaceState(null, "", "/app/selecao?etapa=restricoes&rascunho=assistente");
    render(wrap(<SelectionPage />));

    // The limits step, with the limits the part brought and no "Continuar" question.
    await waitFor(() => expect(window.location.search).not.toContain("rascunho"));
    expect(screen.queryByShadowRole("button", { name: t.draftContinue })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(stepButton(t.stepFunction));
    await waitFor(() => expect(screen.getByLabelText(t.studyName)).toHaveValue("Camada externa"));
    expect(screen.getByLabelText(t.functionText)).toHaveValue("Camada externa de roupa de esqui");
  });

  it("still asks when the draft was not the assistant's", async () => {
    writePlanDraft(7, makeComponent());
    render(wrap(<SelectionPage />));
    expect(await screen.findByShadowRole("button", { name: t.draftContinue })).toBeInTheDocument();
  });

  it("applies a proposal to the study only after the click: function, objective and limits", async () => {
    aiEnabled = true;
    const user = userEvent.setup();
    planProject.mockResolvedValue(makePlan({ mode: "single", components: [makeComponent()] }));
    render(wrap(<SelectionPage />));

    await user.click(await screen.findByShadowRole("button", { name: t.aiOpen }));
    await user.type(
      await screen.findByLabelText(planText.statementLabel),
      "camada externa de roupa de esqui que aguente frio",
    );
    await user.click(screen.getByShadowRole("button", { name: planText.interpret }));
    const card = await screen.findByRole("article", { name: "Camada externa" });
    // Nothing reached the study yet.
    expect(screen.getByLabelText(t.functionText)).toHaveValue("");

    await user.click(within(card).getByRole("button", { name: planText.apply }));
    await waitFor(() =>
      expect(screen.getByLabelText(t.functionText)).toHaveValue("Camada externa de roupa de esqui"),
    );
    expect(screen.getByLabelText(t.objectiveText)).toHaveValue("Mínima massa com resistência ao frio");
  });
});

describe("funil ao lado e botão dividido (D-186)", () => {
  it("keeps the server's funnel beside every input step, and gives the results the whole width", async () => {
    const user = userEvent.setup();
    runSelection.mockResolvedValue(
      result({
        funnel: [{ label: "Densidade ≤ 3", operator: "<=", passed: 5, remaining: 5 }],
      }),
    );
    render(wrap(<SelectionPage />));

    const pane = await screen.findByShadowRole("complementary", { name: t.live.region });
    await waitFor(() => expect(within(pane).getByText("Densidade ≤ 3")).toBeInTheDocument());
    // What the step removed, from the backend's own counts: 12 → 5.
    expect(within(pane).getByText(`−7 ${t.eliminated}`)).toBeInTheDocument();
    expect(within(pane).getByText(t.live.remainOf(12))).toBeInTheDocument();

    await user.click(stepButton(t.stepObjective));
    expect(screen.getByShadowRole("complementary", { name: t.live.region })).toBeInTheDocument();

    await clickRun(user);
    await waitFor(() =>
      expect(screen.queryByShadowRole("complementary", { name: t.live.region })).not.toBeInTheDocument(),
    );
  });

  it("says in words that no limit has cut the catalogue yet", async () => {
    render(wrap(<SelectionPage />));
    const pane = await screen.findByShadowRole("complementary", { name: t.live.region });
    await waitFor(() => expect(within(pane).getByText(t.live.noLimits)).toBeInTheDocument());
  });

  it("splits Run once there is an objective, and the menu runs the limits alone", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));

    // Without an objective there is nothing else to run: a plain button.
    await user.click(stepButton(t.stepConstraints));
    expect(screen.queryByShadowRole("button", { name: t.runMenu })).not.toBeInTheDocument();

    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getByRole("combobox", { name: t.criterion }), density.name);
    await user.keyboard("{Enter}");
    await user.click(stepButton(t.stepConstraints));

    // The live count sends the same constraints-only request, so the run is
    // told apart by what it does: it opens the results.
    runSelection.mockResolvedValue(result({ final_count: 3 }));
    await user.click(screen.getByShadowRole("button", { name: t.runMenu }));
    await user.click(await screen.findByShadowRole("menuitem", { name: new RegExp(t.runLimitsOnly) }));

    await waitFor(() =>
      expect(screen.queryByShadowRole("complementary", { name: t.live.region })).not.toBeInTheDocument(),
    );
    const calls = runSelection.mock.calls.map((c) => c[0] as { ranking: unknown; index: unknown });
    expect(calls.every((c) => c.ranking === null && c.index === null)).toBe(true);
  });
});

describe("função vinda do Início (D-195)", () => {
  it("opens on the function step with the composer's text in the function field", async () => {
    searchParams.set("etapa", "funcao");
    searchParams.set("funcao", "Viga leve e rígida em flexão");
    render(wrap(<SelectionPage />));
    expect(await screen.findByRole("textbox", { name: t.functionText })).toHaveValue(
      "Viga leve e rígida em flexão",
    );
  });
});

// D-202: `?etapa=resultados` before any run used to print "Execute a seleção
// para ver os resultados" together with "Nenhum candidato após os limites" —
// two sentences that contradict each other (nothing has been evaluated, so
// nothing can have been ruled out) — and the stepper cut the reason off.
describe("resultados antes de executar (D-202)", () => {
  it("diz só que ainda não foi executado, sem a frase de 'nenhum candidato'", async () => {
    searchParams.set("etapa", "resultados");
    render(wrap(<SelectionPage />));

    expect(await screen.findByShadowText(t.notRunTitle)).toBeInTheDocument();
    expect(screen.getByShadowText(t.notRunDescription)).toBeInTheDocument();
    expect(screen.queryByShadowText(t.emptyResults)).toBeNull();
  });

  it("oferece o botão de executar ali mesmo, e ele executa", async () => {
    const user = userEvent.setup();
    searchParams.set("etapa", "resultados");
    runSelection.mockResolvedValue(result({ final_count: 2 }));
    render(wrap(<SelectionPage />));

    await screen.findByShadowText(t.notRunTitle);
    const run = screen.getByShadowRole("button", { name: t.run });
    await waitFor(() => expect(run).toBeEnabled());
    await user.click(run);

    // The candidate counter's preview calls the same endpoint, so the proof is
    // on screen: the placeholder gives way to the results.
    await waitFor(() =>
      expect(screen.getByShadowRole("heading", { name: t.winnerNoneTitle })).toBeInTheDocument(),
    );
    expect(screen.queryByShadowText(t.notRunTitle)).toBeNull();
  });

  it("o passo bloqueado mostra o motivo inteiro: o Stepper não trunca nenhuma linha", async () => {
    render(wrap(<SelectionPage />));
    const results = await screen.findByShadowRole("button", {
      name: new RegExp(t.stepResults, "i"),
    });
    expect(results).toHaveTextContent(t.blockedResults);
    for (const line of results.querySelectorAll("span.block")) {
      expect(line.className).not.toContain("truncate");
    }
  });
});

// --- D-210: steps, progress, what is missing, templates, funnel, two runs ----

describe("assistente em passos (D-210)", () => {
  const w = wizardText;
  const prop = (slug: string, name: string): PropertyDefinition => ({ ...density, slug, name });
  const springTemplate: StudyTemplate = {
    slug: "mola-leve",
    name: "Mola leve",
    summary: "Mola que armazena o máximo de energia elástica por unidade de massa.",
    function_text: "Mola (armazenar energia elástica)",
    objective_text: "Minimizar a massa para a mesma energia armazenada",
    design_constraint: "Não escoar",
    free_variables: ["dimensões da mola"],
    universe: "material",
    stages: [
      {
        kind: "limit",
        enabled: true,
        root_group: {
          operator: "AND",
          constraints: [
            { operator: "exists", property_slug: "limite_escoamento" },
            { operator: "exists", property_slug: "modulo_young" },
            { operator: "exists", property_slug: "densidade" },
          ],
          groups: [],
        },
      },
    ],
    index: {
      name: "Mola leve (σy²/Eρ)",
      expression: "limite_escoamento ** 2 / (modulo_young * densidade)",
      goal: "maximize",
    },
    index_slug: null,
    criteria: [{ key: "__index__", weight: 1, direction: null }],
    reference: "Ashby",
    available: true,
    missing_properties: [],
  };

  it("asks the light funnel endpoint while editing, never a full run", async () => {
    previewFunnel.mockResolvedValue({
      universe: "material",
      initial_count: 40,
      combinator: "AND",
      final_count: 31,
      funnel: [{ label: "Densidade existe", operator: "exists", passed: 31, remaining: 31 }],
      stages: [],
    });
    render(wrap(<SelectionPage />));
    const pane = await screen.findByShadowRole("complementary", { name: t.live.region });
    await waitFor(() => expect(within(pane).getByText("Densidade existe")).toBeInTheDocument());
    expect(within(pane).getByText(t.live.remainOf(40))).toBeInTheDocument();
    expect(previewFunnel.mock.calls[0]?.[0]).toMatchObject({ universe: "material" });
    expect(runSelection).not.toHaveBeenCalled();
  });

  it("counts the steps that are ready in the progress bar", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    // D-276: an untouched study shows no summary, no notes and no bar at zero.
    expect(screen.queryByText(w.progress.count(0, 3))).not.toBeInTheDocument();
    expect(screen.queryByLabelText(flowText.notes.studyLabel)).not.toBeInTheDocument();
    expect(screen.queryByText(w.doc.notDescribed)).not.toBeInTheDocument();
    await user.type(screen.getByShadowRole("textbox", { name: t.studyName }), "Viga");
    expect(screen.getByLabelText(flowText.notes.studyLabel)).toBeInTheDocument();
    expect(screen.getByText(w.doc.notDescribed)).toBeInTheDocument();
    expect(screen.getByText(w.progress.count(1, 3))).toBeInTheDocument();
    await user.click(screen.getByShadowRole("button", { name: w.progress.next(t.stepObjective) }));
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");
  });

  it("applies a ready-made study in one click, and Desfazer puts back what was there", async () => {
    const user = userEvent.setup();
    propertiesMock = [
      density,
      prop("modulo_young", "Módulo de Young"),
      prop("limite_escoamento", "Limite de escoamento"),
    ];
    listStudyTemplates.mockResolvedValue([springTemplate]);
    render(wrap(<SelectionPage />));

    const nameField = screen.getByShadowRole("textbox", { name: t.studyName });
    await user.type(nameField, "Meu estudo");
    await user.click(await screen.findByShadowRole("button", { name: w.templates.useAria("Mola leve") }));

    expect(nameField).toHaveValue("Mola leve");
    // On screen with its Desfazer, and said once through the live region.
    expect(screen.getAllByText(w.templates.applied("Mola leve")).length).toBeGreaterThan(0);
    expect(stepButton(t.stepConstraints)).toHaveTextContent("3 limites");
    // No catalogue index with this formulation: the same expression, as a custom one.
    expect(stepButton(t.stepObjective)).toHaveTextContent(t.customIndex);

    await user.click(screen.getByShadowRole("button", { name: t.exampleUndo }));
    expect(nameField).toHaveValue("Meu estudo");
  });

  it("runs a template straight to the results", async () => {
    const user = userEvent.setup();
    listStudyTemplates.mockResolvedValue([springTemplate]);
    render(wrap(<SelectionPage />));
    await user.click(await screen.findByShadowRole("button", { name: w.templates.useAria("Mola leve") }));
    await user.click(screen.getByShadowRole("button", { name: w.templates.goToConstraints }));
    await clickRun(user);
    await waitFor(() => expect(runSelection).toHaveBeenCalled());
    const request = runSelection.mock.calls.at(-1)![0];
    expect(request.index?.expression).toBe(springTemplate.index.expression);
    expect(request.ranking?.criteria).toEqual([{ key: "__index__", weight: 1, direction: null }]);
  });

  it("takes the reader from a disabled Run to the field that is missing", async () => {
    previewWeights.mockImplementation(async (payload) =>
      payload.criteria.some((c) => c.weight === null)
        ? closedPreview(payload, { status: "incomplete", can_run: false })
        : closedPreview(payload),
    );
    propertiesMock = [density, { ...density, id: 2, name: "Módulo de Young", slug: "modulo_young" }];
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("button", { name: t.continueToCriteria }));
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getAllByRole("combobox", { name: t.criterion })[0]!, "Densidade");
    await user.keyboard("{Enter}");
    await user.click(screen.getByShadowRole("button", { name: t.addCriterion }));
    await user.type(screen.getAllByRole("combobox", { name: t.criterion })[1]!, "Módulo");
    await user.keyboard("{Enter}");

    await user.click(stepButton(t.stepConstraints));
    await screen.findByText(t.weights.issues.missing_weight, { selector: "#executar-motivo" });
    await user.click(screen.getByShadowRole("button", { name: t.weights.fixWeights }));
    const second = (screen.getAllByShadowLabelText(t.weight) as HTMLInputElement[])[1]!;
    await waitFor(() => expect(document.activeElement).toBe(second));
  });

  it("names an empty custom index as what keeps Run disabled", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.click(stepButton(t.stepObjective));
    await user.click(screen.getByShadowRole("radio", { name: new RegExp(t.customIndex) }));
    await user.click(stepButton(t.stepConstraints));
    expect(
      await screen.findByText(w.blockers.indexExpressionMissing, { selector: "#executar-motivo" }),
    ).toBeInTheDocument();
    expect(screen.getByShadowRole("button", { name: t.run })).toBeDisabled();
  });

  it("runs with Ctrl + Enter on the step that holds Run, and nowhere else", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await user.keyboard("{Control>}{Enter}{/Control}");
    // The funnel preview answers through the same mock, so the proof is the screen.
    expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step");
    expect(screen.queryByShadowRole("heading", { name: t.winnerNoneTitle })).toBeNull();

    await user.click(stepButton(t.stepConstraints));
    await waitFor(() => expect(screen.getByShadowRole("button", { name: t.run })).toBeEnabled());
    await user.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() =>
      expect(screen.getByShadowRole("heading", { name: t.winnerNoneTitle })).toBeInTheDocument(),
    );
  });

  // D-246: the step chord, never a bare key and never inside a field.
  it("moves between steps with Alt + Shift + arrows, outside fields only", async () => {
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    (document.activeElement as HTMLElement | null)?.blur();

    await user.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}");
    expect(stepButton(t.stepObjective)).toHaveAttribute("aria-current", "step");
    await user.keyboard("{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}");
    expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step");

    // Typing in a field, the chord selects text and the step stays put.
    const field = screen.getAllByRole("textbox")[0]!;
    field.focus();
    await user.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}");
    expect(stepButton(t.stepFunction)).toHaveAttribute("aria-current", "step");

    // Results with no run stays closed to the chord, as it is in the stepper.
    await user.click(stepButton(t.stepConstraints));
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}");
    expect(stepButton(t.stepConstraints)).toHaveAttribute("aria-current", "step");
  });

  it("compares the second run of the study with the first, through the backend", async () => {
    diffRuns.mockResolvedValue({
      rows: [],
      entered: 0,
      left: 0,
      moved: 0,
      unchanged: 0,
      winners_before: [],
      winners_after: [],
      winner_changed: false,
    });
    const user = userEvent.setup();
    render(wrap(<SelectionPage />));
    await clickRun(user);
    await screen.findByShadowRole("heading", { name: t.winnerNoneTitle });
    expect(screen.queryByText(w.runs.title)).toBeNull();

    await user.click(screen.getByShadowRole("button", { name: t.back }));
    await clickRun(user);
    expect(await screen.findByText(w.runs.title)).toBeInTheDocument();
    await waitFor(() => expect(diffRuns).toHaveBeenCalledTimes(1));
    // The results now carry the per-material tab, with its own actions.
    expect(screen.getByShadowRole("tab", { name: new RegExp(w.explain.tab) })).toBeInTheDocument();
  });
});
