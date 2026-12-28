import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SnackbarProvider } from "@/components/ui/Snackbar";
import type { ReactNode } from "react";
import { ptBR } from "@/lib/i18n";
import { installWideViewport } from "@/lib/testing/viewport";
import { StartScreen } from "@/components/marketing/StartScreen";
import { describeViolations, findA11yViolations } from "@/lib/testing/axe";
import { curveList, stressStrain } from "@/components/charts/curveFixtures";
import { ordinalValues } from "@/components/material/ordinalFixtures";
import { releaseDiff, releaseList, steelItem } from "@/components/catalog/releaseFixtures";
// The load-case picker is an `md-outlined-select`: the real combobox lives in
// its shadow root, where the plain `screen` above cannot reach.
import { screen as shadowScreen } from "shadow-dom-testing-library";
import type {
  AIStatus,
  ApplicationArchetype,
  BatteryChemistry,
  ChartData,
  Comparison,
  CompositionEntry,
  CostResult,
  EcoAuditResult,
  DashboardOverview,
  MaterialClass,
  MaterialClassDetail,
  MaterialDetail,
  MaterialListItem,
  LoadCase,
  PerformanceIndex,
  Process,
  ProcessClass,
  ProcessClassDetail,
  ProcessDetail,
  PropertyDefinition,
  PropertyDistribution,
  PropertyMap,
  SolveResult,
  SynthesisKindInfo,
  SynthesisPreview,
  TransportMode,
  StudySummary,
} from "@/lib/types";
import { allowLoadedRunner } from "@/lib/testing/loadedRunner";

// Long, CPU-bound jsdom walks: see lib/testing/loadedRunner.ts.
allowLoadedRunner();

/**
 * Accessibility over the screens, not only over the primitives.
 *
 * A button can pass every axe rule and still land on a page where the table has
 * no name, the filter has no label and the figure is a wall of `<path>`. These
 * mount each main route with the API stubbed, so the check runs in `npm run
 * test` — the same gate the CI already blocks on — instead of in an audit
 * nobody repeats.
 *
 * Automated rules catch roughly a third of real barriers. The keyboard walk and
 * the contrast measurements are a checklist in docs/11-usabilidade.md §8; this
 * file is what keeps a regression from reaching a pull request unnoticed.
 */

// Plotly never renders here — which is exactly the situation of a reader who
// cannot see it. Whatever the assertions find is what that reader gets.
vi.mock("react-plotly.js", () => ({ default: () => null }));

// Several routes read their initial state from the query string, and a screen
// that never got past its empty state is not the screen worth auditing.
// The notebook screens below open the Studio, which starts open only from `xl` (D-149).
installWideViewport();
const nav = vi.hoisted(() => ({ query: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  // `id` for the material datasheet, `slug` for the browse routes (P1-4). Both
  // at once because each page reads only its own key, and a `slug` of undefined
  // leaves those queries disabled — the page would stay on its loading state and
  // the audit would time out on a screen that never rendered.
  useParams: () => ({ id: "1", slug: "fundicao" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
}));

const classes: MaterialClass[] = [
  {
    id: 1,
    name: "Metais",
    slug: "metais",
    parent_id: null,
    description: null,
    material_count: 2,
  },
  {
    id: 2,
    name: "Cerâmicas",
    slug: "ceramicas",
    parent_id: null,
    description: null,
    material_count: 1,
  },
];

const materials: MaterialListItem[] = [
  {
    id: 1,
    name: "Aço 1020",
    class_name: "Metais",
    class_slug: "metais",
    subclass: "Aço-carbono",
    is_demo: true,
    is_own_record: false,
    keywords: ["estrutural"],
    quality: { medido: 4, importado: 0, estimado: 1, missing: 0 },
    designations: [],
  },
  {
    id: 2,
    name: "Alumina",
    class_name: "Cerâmicas",
    class_slug: "ceramicas",
    subclass: null,
    is_demo: true,
    is_own_record: false,
    keywords: [],
    quality: { medido: 0, importado: 2, estimado: 0, missing: 3 },
    designations: [],
  },
];

function property(
  slug: string,
  name: string,
  overrides: Partial<PropertyDefinition> = {},
): PropertyDefinition {
  return {
    display_unit: null,
    id: slug === "densidade" ? 1 : 2,
    name,
    slug,
    symbol: slug === "densidade" ? "ρ" : "E",
    description: null,
    category: slug === "densidade" ? "FISICA" : "MECANICA",
    physical_dimension: "densidade",
    canonical_unit: "kg/m**3",
    accepted_units: ["kg/m**3", "g/cm**3"],
    is_interval: false,
    better_direction: "LOWER",
    allows_log_scale: true,
    value_count: 2,
    ...overrides,
  };
}

const properties: PropertyDefinition[] = [
  property("densidade", "Densidade"),
  property("modulo_young", "Módulo de Young", {
    canonical_unit: "Pa",
    accepted_units: ["Pa", "GPa"],
    better_direction: "HIGHER",
    physical_dimension: "pressao",
  }),
];

const indices: PerformanceIndex[] = [
  {
    id: 1,
    name: "Viga leve limitada por rigidez",
    slug: "viga-leve-rigidez",
    expression: "modulo_young ** 0.5 / densidade",
    goal: "maximize",
    description: null,
    assumptions: { funcao: "Viga em flexão" },
    dimension: "Pa**0.5 * m**3 / kg",
    is_demo: true,
  },
];

const propertyMap: PropertyMap = {
  scale: "log",
  x_axis: {
    is_index: false,
    property_slug: "densidade",
    property_name: "Densidade",
    expression: null,
    symbol: "ρ",
    unit: "kg/m**3",
    category: "FISICA",
    better_direction: "LOWER",
    allows_log_scale: true,
    min_value: 2500,
    max_value: 7850,
  },
  y_axis: {
    is_index: false,
    property_slug: "modulo_young",
    property_name: "Módulo de Young",
    expression: null,
    symbol: "E",
    unit: "Pa",
    category: "MECANICA",
    better_direction: "HIGHER",
    allows_log_scale: true,
    min_value: 2e11,
    max_value: 3.7e11,
  },
  points: [
    {
      material_id: 1,
      material_name: "Aço 1020",
      class_name: "Metais",
      class_slug: "metais",
      is_demo: true,
      x: 7850,
      y: 2e11,
      x_min: null,
      x_max: null,
      y_min: 1.9e11,
      y_max: 2.1e11,
      x_uncertainty: 50,
      y_uncertainty: null,
      x_is_interval: false,
      y_is_interval: true,
      x_quality: "MEDIDO",
      y_quality: "IMPORTADO",
      index_value: 5.7,
      index_undefined_reason: null,
    },
    {
      material_id: 2,
      material_name: "Alumina",
      class_name: "Cerâmicas",
      class_slug: "ceramicas",
      is_demo: true,
      x: 3900,
      y: 3.7e11,
      x_min: null,
      x_max: null,
      y_min: null,
      y_max: null,
      x_uncertainty: null,
      y_uncertainty: null,
      x_is_interval: false,
      y_is_interval: false,
      x_quality: "ESTIMADO",
      y_quality: "MEDIDO",
      // No index for this one, and the backend says why — the table has to
      // repeat the reason rather than leave the cell blank.
      index_value: null,
      index_undefined_reason: "Sem valor de módulo de Young",
    },
  ],
  envelopes: [],
  envelopes_alt: [],
  excluded: [
    {
      material_id: 3,
      name: "Liga experimental",
      reason: "Sem valor em ambos os eixos",
    },
  ],
  index: null,
  considered_count: 3,
  plotted_count: 2,
  notes: [],
};

const comparison: Comparison = {
  normalization: "minmax",
  properties: [
    {
      property_slug: "densidade",
      property_name: "Densidade",
      symbol: "ρ",
      unit: "kg/m**3",
      category: "FISICA",
      better_direction: "LOWER",
      allows_log_scale: true,
      min_value: 3900,
      max_value: 7850,
      present_count: 1,
      missing_material_ids: [2],
    },
  ],
  materials: [
    {
      material_id: 1,
      name: "Aço 1020",
      class_name: "Metais",
      class_slug: "metais",
      is_demo: true,
      complete: true,
      cells: [
        {
          display_unit: null,
          display_value: null,
          display_min: null,
          display_max: null,
          display_uncertainty: null,
          property_slug: "densidade",
          is_missing: false,
          value: 7850,
          normalized: 0,
          value_min: null,
          value_max: null,
          original_value: 7.85,
          original_unit: "g/cm**3",
          conversion_method: "pint",
          uncertainty: null,
          data_quality: "MEDIDO",
          source_label: "ASM",
          measurement_condition: null,
          difference_pct: null,
          difference_state: "sem_referencia",
        },
      ],
    },
    {
      material_id: 2,
      name: "Alumina",
      class_name: "Cerâmicas",
      class_slug: "ceramicas",
      is_demo: true,
      complete: false,
      // Nothing recorded, so the figure has no bar to draw. Both the table view
      // and the figure's data table have to say that in words.
      cells: [
        {
          display_unit: null,
          display_value: null,
          display_min: null,
          display_max: null,
          display_uncertainty: null,
          property_slug: "densidade",
          is_missing: true,
          value: null,
          normalized: null,
          value_min: null,
          value_max: null,
          original_value: null,
          original_unit: null,
          conversion_method: null,
          uncertainty: null,
          data_quality: null,
          source_label: null,
          measurement_condition: null,
          difference_pct: null,
          difference_state: "sem_referencia",
        },
      ],
    },
  ],
  notes: [],
};

const chart: ChartData = {
  x_property_slug: "densidade",
  x_property_name: "Densidade",
  x_unit: "kg/m**3",
  y_property_slug: "modulo_young",
  y_property_name: "Módulo de Young",
  y_unit: "Pa",
  points: [
    {
      material_id: 1,
      material_name: "Aço 1020",
      class_name: "Metais",
      x: 7850,
      y: 2e11,
    },
    {
      material_id: 2,
      material_name: "Alumina",
      class_name: "Cerâmicas",
      x: 3900,
      y: 3.7e11,
    },
  ],
  excluded_material_ids: [3],
};

function compositionRow(overrides: Partial<CompositionEntry>): CompositionEntry {
  return {
    element: "Cr",
    element_name: "Cromo",
    atomic_number: 24,
    state: "faixa",
    value_min: null,
    value_max: null,
    value_nominal: null,
    original_unit: "%",
    normalized_min: null,
    normalized_max: null,
    normalized_nominal: null,
    canonical_unit: "percent",
    conversion_method: "identity:percent",
    notes: null,
    data_quality: "ESTIMADO",
    source_label: "Dataset Demo MaterialSelect",
    citation: null,
    is_demo: true,
    ...overrides,
  };
}

const materialDetail: MaterialDetail = {
  id: 1,
  name: "Aço 1020",
  class_id: 1,
  class_name: "Metais",
  class_slug: "metais",
  subclass: "Aço-carbono",
  description: "Aço de baixo carbono.",
  is_demo: true,
  is_own_record: false,
  is_active: true,
  keywords: ["estrutural"],
  // P0-2: the sheet always carries the join, empty or not.
  processes: [],
  // D-105: one row of each composition state and a designation, so the audit
  // reaches the two tables and the written absence.
  designations: [
    {
      system: "UNS",
      system_label: "UNS",
      code: "DEMO-S001",
      region: null,
      source_label: "Dataset Demo MaterialSelect",
      citation: "Tabela fictícia",
      is_demo: true,
    },
  ],
  composition: [
    compositionRow({ element: "Cr", element_name: "Cromo", normalized_min: 17.5, normalized_max: 19.5, value_min: 17.5, value_max: 19.5 }),
    compositionRow({ element: "C", element_name: "Carbono", normalized_max: 0.07, value_max: 0.07 }),
    compositionRow({ element: "Mo", element_name: "Molibdênio", state: "ausente", original_unit: null }),
    compositionRow({ element: "Fe", element_name: "Ferro", state: "resto", original_unit: null }),
  ],
  property_groups: [
    {
      category: "FISICA",
      properties: [
        {
          display_unit: null,
          display_value: null,
          display_min: null,
          display_max: null,
          display_typical: null,
          display_uncertainty: null,
          property_slug: "densidade",
          property_name: "Densidade",
          symbol: "ρ",
          category: "FISICA",
          is_missing: false,
          is_interval: false,
          value_scalar: 7.85,
          value_min: null,
          value_max: null,
          value_typical: null,
          original_unit: "g/cm**3",
          normalized_value: 7850,
          canonical_unit: "kg/m**3",
          conversion_method: "pint",
          uncertainty: null,
          measurement_condition: null,
          notes: null,
          data_quality: "MEDIDO",
          source_label: "ASM",
        },
        {
          display_unit: null,
          display_value: null,
          display_min: null,
          display_max: null,
          display_typical: null,
          display_uncertainty: null,
          property_slug: "modulo_young",
          property_name: "Módulo de Young",
          symbol: "E",
          category: "MECANICA",
          // Nothing recorded: the sheet must say so, and axe must still find a
          // named, reachable control behind it.
          is_missing: true,
          is_interval: false,
          value_scalar: null,
          value_min: null,
          value_max: null,
          value_typical: null,
          original_unit: null,
          normalized_value: null,
          canonical_unit: "Pa",
          conversion_method: null,
          uncertainty: null,
          measurement_condition: null,
          notes: null,
          data_quality: "ESTIMADO",
          source_label: null,
        },
      ],
    },
  ],
};

const studies: StudySummary[] = [
  {
    id: 7,
    name: "Painel de fuselagem",
    description: null,
    created_at: "2026-03-14T10:00:00Z",
    constraint_count: 3,
    universe: "material",
    criterion_count: 1,
    stage_count: 1,
  },
];

// The panel is the screen with the most numbers per square centimetre, so the
// fixture keeps every state its components have to render differently: a class
// with full coverage and one with a gap, a `filled_pct` of `null` (which is
// absence, never `0`), and a property whose distribution has boxes.
const overview: DashboardOverview = {
  materials: 3,
  demo_materials: 3,
  classes: 2,
  properties: 2,
  coverage: {
    filled: 4,
    declared_missing: 1,
    not_recorded: 1,
    slots: 6,
    filled_pct: 66.7,
  },
  by_quality: [
    { bucket: "MEDIDO", count: 2, share_pct: 33.3 },
    { bucket: "IMPORTADO", count: 2, share_pct: 33.3 },
    { bucket: "AUSENTE", count: 1, share_pct: 16.7 },
    { bucket: "NAO_REGISTRADO", count: 1, share_pct: 16.7 },
  ],
  by_class: [
    {
      slug: "metais",
      name: "Metais",
      materials: 2,
      coverage: {
        filled: 4,
        declared_missing: 0,
        not_recorded: 0,
        slots: 4,
        filled_pct: 100,
      },
    },
    {
      slug: "ceramicas",
      name: "Cerâmicas",
      materials: 1,
      coverage: {
        filled: 0,
        declared_missing: 1,
        not_recorded: 1,
        slots: 2,
        filled_pct: null,
      },
    },
  ],
  by_property: [
    {
      slug: "modulo_young",
      name: "Módulo de Young",
      category: "MECANICA",
      canonical_unit: "Pa",
      coverage: {
        filled: 3,
        declared_missing: 0,
        not_recorded: 0,
        slots: 3,
        filled_pct: 100,
      },
    },
    {
      slug: "densidade",
      name: "Densidade",
      category: "FISICA",
      canonical_unit: "kg/m**3",
      coverage: {
        filled: 1,
        declared_missing: 1,
        not_recorded: 1,
        slots: 3,
        filled_pct: 33.3,
      },
    },
  ],
  gaps: [
    {
      slug: "densidade",
      name: "Densidade",
      category: "FISICA",
      canonical_unit: "kg/m**3",
      coverage: {
        filled: 1,
        declared_missing: 1,
        not_recorded: 1,
        slots: 3,
        filled_pct: 33.3,
      },
    },
  ],
};

const distribution: PropertyDistribution = {
  display_unit: null,
  property_slug: "densidade",
  property_name: "Densidade",
  category: "FISICA",
  canonical_unit: "kg/m**3",
  allows_log_scale: true,
  boxes: [
    {
      class_slug: "metais",
      class_name: "Metais",
      count: 2,
      minimum: 2700,
      q1: 3500,
      median: 4900,
      q3: 6800,
      maximum: 7850,
    },
  ],
  // A class the panel must *name* as having no data, rather than draw as zero.
  classes_without_data: ["Cerâmicas"],
};

// `enabled: true` on purpose. The selection screen embeds the AI panel, and a
// disabled layer collapses it to a single heading — the audit would then pass
// over a card that is not the one shipped to a user with the layer on.
const aiStatus: AIStatus = {
  enabled: true,
  provider: "mock",
  simulated: true,
  disclaimer: "Sugestões simuladas, sem chamada a modelo externo.",
};

// `ApiError` comes from the real module: the pages narrow on it with
// `instanceof`, and a look-alike declared here would silently never match.
// P1-4: the browse screens. Populated rather than empty, because an empty page
// is an empty state and not the screen worth auditing — the violations live in
// the trail, the badges and the provenance triggers a real folder renders.
const processClasses: ProcessClass[] = [
  {
    id: 1,
    name: "Conformação",
    slug: "conformacao",
    parent_id: null,
    description: null,
    process_count: 0,
  },
  {
    id: 2,
    name: "Conformação em estado líquido",
    slug: "conformacao-liquido",
    parent_id: 1,
    description: null,
    process_count: 1,
  },
];

const processes: Process[] = [
  {
    id: 10,
    name: "Fundição",
    slug: "fundicao",
    class_id: 2,
    class_name: "Conformação em estado líquido",
    class_slug: "conformacao-liquido",
    description: "Verte metal líquido num molde.",
    is_demo: true,
    material_count: 2,
  },
];

const processDetail: ProcessDetail = {
  ...(processes[0] as Process),
  attributes: [
    {
      display_unit: null,
      display_value: null,
      display_min: null,
      display_max: null,
      display_typical: null,
      display_uncertainty: null,
      attribute_id: 1,
      attribute_name: "Faixa de massa",
      attribute_slug: "faixa-massa",
      kind: "ENVELOPE",
      value_scalar: null,
      value_min: 0.2,
      value_max: 400,
      value_typical: 200.1,
      labels: [],
      original_unit: "kg",
      normalized_value: 200.1,
      normalized_min: 0.2,
      normalized_max: 400,
      canonical_unit: "kg",
      conversion_method: "identity:kg",
      uncertainty: null,
      measurement_condition: null,
      notes: null,
      source_label: "Dados demonstrativos",
      data_quality: "ESTIMADO",
      is_missing: false,
    },
    {
      display_unit: null,
      display_value: null,
      display_min: null,
      display_max: null,
      display_typical: null,
      display_uncertainty: null,
      attribute_id: 2,
      attribute_name: "Lote econômico",
      attribute_slug: "lote-economico",
      kind: "ESCALAR",
      value_scalar: null,
      value_min: null,
      value_max: null,
      value_typical: null,
      labels: [],
      original_unit: null,
      normalized_value: null,
      normalized_min: null,
      normalized_max: null,
      canonical_unit: null,
      conversion_method: null,
      uncertainty: null,
      measurement_condition: null,
      notes: null,
      source_label: null,
      data_quality: "ESTIMADO",
      is_missing: true,
    },
  ],
};

const processFamily: ProcessClassDetail = {
  ...(processClasses[0] as ProcessClass),
  applications: "Produção em série da forma primária.",
  // Null on purpose: the written-absence path is the one worth auditing.
  characteristics: null,
  ancestors: [],
  children: [processClasses[1] as ProcessClass],
  descendant_process_count: 1,
  processes: [],
};

const materialFamily: MaterialClassDetail = {
  ...(classes[0] as MaterialClass),
  applications: "Estruturas e componentes de máquina.",
  characteristics: "Condutores, dúcteis, módulo alto.",
  ancestors: [],
  children: [],
  descendant_material_count: 2,
};

// P2: um caso de carga e uma resposta de dimensionamento. O caso traz a
// derivação inteira porque é ela que a tela abre num <details> — auditar a
// tela sem ela auditaria metade.
const loadCases: LoadCase[] = [
  {
    key: "viga-rigidez",
    label: "Viga em flexão, rigidez especificada",
    summary: "Viga que não pode fletir mais do que o projeto admite.",
    function_label: "Viga em flexão, rigidez especificada",
    constraint_label: "Rigidez à flexão S especificada",
    objective_label: "Minimizar massa",
    free_variable_label: "Área da seção A",
    fixed_labels: ["Comprimento L", "Rigidez S"],
    derivation: [
      "Objetivo: m = A · L · ρ.",
      "Restrição: S = C · E · I / L³.",
      "Isolando a variável livre: A = √(12 · S · L³ / (C · E)).",
      "Minimizar a massa é maximizar √E/ρ.",
    ],
    reference: "Ashby, Material Selection in Mechanical Design",
    index_slug: "viga-leve-rigidez",
    index_name: "Viga leve limitada por rigidez",
    index_expression: "sqrt(modulo_young) / densidade",
    index_goal: "maximize",
    cost_index_slug: "viga-leve-rigidez-custo",
    cost_index_name: "Viga barata limitada por rigidez",
    cost_index_expression: "sqrt(modulo_young) / (densidade * custo_massa)",
    cost_objective_label: "Minimizar custo de material",
    objective_unit: "kg",
    free_unit: "m**2",
    variables: [
      {
        key: "comprimento",
        label: "Comprimento",
        unit: "m",
        help_text: "Vão livre.",
      },
      {
        key: "rigidez",
        label: "Rigidez exigida",
        unit: "N/m",
        help_text: "Força por deslocamento.",
      },
      {
        key: "constante_apoio",
        label: "Constante de apoio e carregamento",
        unit: "dimensionless",
        help_text: "Constante C da flecha.",
      },
    ],
    supports: [
      {
        key: "biapoiada-central",
        label: "Biapoiada, carga no meio do vão",
        variable_key: "constante_apoio",
        value: 48,
        note: null,
      },
    ],
  },
];

// P3: o Synthesizer. A prévia traz uma propriedade **sem** lei de propósito —
// a ausência com motivo escrito é metade do que esta tela mostra, e auditar só
// os valores deixaria essa metade sem auditoria.
const synthesisKinds: SynthesisKindInfo[] = [
  {
    kind: "composito",
    label: "Compósito de dois constituintes",
    note: "O módulo sai como par de limites porque depende da direção.",
    rules: {
      densidade: {
        key: "volume-linear",
        label: "Regra das misturas por volume",
        formula: "x = f·xA + (1 − f)·xB",
        basis: "exato",
        basis_label: "Exata",
      },
    },
    without_rule: { limite_escoamento: "Controlada pela interface." },
  },
  {
    kind: "espuma",
    label: "Espuma de um sólido",
    note: "As escalas de Gibson–Ashby são empíricas.",
    rules: {},
    without_rule: {},
  },
  {
    kind: "painel",
    label: "Painel sanduíche",
    note: "Um painel não é uma mistura, é um arranjo.",
    rules: {},
    without_rule: {},
  },
];

const synthesisPreview: SynthesisPreview = {
  kind: "composito",
  kind_label: "Compósito de dois constituintes",
  kind_note: "O módulo sai como par de limites porque depende da direção.",
  parents: ["Aço 1020", "Alumínio 6061"],
  parameters: { fracao_volumetrica: 0.6 },
  values: [
    {
      slug: "densidade",
      name: "Densidade",
      canonical_unit: "kg/m**3",
      value: 1560,
      value_min: null,
      value_max: null,
      rule: {
        key: "volume-linear",
        label: "Regra das misturas por volume",
        formula: "x = f·xA + (1 − f)·xB",
        basis: "exato",
        basis_label: "Exata",
      },
      quality: "ESTIMADO",
    },
  ],
  skipped: [
    {
      slug: "limite_escoamento",
      name: "Limite de escoamento",
      reason: "Resistência de compósito é controlada pela interface.",
    },
  ],
};

// P3: o Eco Audit. Uma fase sem carbono e um pódio recusado entram de propósito
// — é o estado que a tela desenha com rótulo escrito, e auditar só o caminho
// feliz deixaria essa metade sem auditoria.
const transportModes: TransportMode[] = [
  {
    slug: "maritimo",
    name: "Marítimo (navio de carga)",
    description: null,
    energy_intensity: 0.16,
    carbon_intensity: 0.012,
    is_demo: true,
  },
];

const ecoResult: EcoAuditResult = {
  components: [],
  transport_legs: [],
  material_id: 1,
  material_name: "Aço 1020",
  process_id: 1,
  process_name: "Fundição em areia",
  transport_mode: transportModes[0]!,
  transport_distance_km: 1500,
  mass_in_part: 2,
  mass_bought: 2.5,
  scrap_fraction: 0.2,
  recycled_fraction: 0,
  use_model: "movel",
  end_of_life: "reciclagem",
  phases: [
    {
      phase: "material",
      label: "Material",
      energy: 525,
      carbon: 31.25,
      detail: "massa comprada × primária",
      energy_missing: [],
      carbon_missing: [],
      energy_reason: null,
      carbon_reason: null,
    },
    {
      phase: "manufatura",
      label: "Manufatura",
      energy: 27.5,
      carbon: null,
      detail: "massa comprada × energia do processo por kg",
      energy_missing: [],
      carbon_missing: ["co2-processo"],
      energy_reason: null,
      carbon_reason: "Dados ausentes: co2-processo",
    },
    {
      phase: "transporte",
      label: "Transporte",
      energy: 2.7,
      carbon: 0.204,
      detail: "massa da peça (t) × distância (km) × intensidade do modal",
      energy_missing: [],
      carbon_missing: [],
      energy_reason: null,
      carbon_reason: null,
    },
    {
      phase: "uso",
      label: "Uso",
      energy: 1000,
      carbon: 70,
      detail: "massa da peça × distância × intensidade de uso",
      energy_missing: [],
      carbon_missing: [],
      energy_reason: null,
      carbon_reason: null,
    },
    {
      phase: "fim-de-vida",
      label: "Fim de vida",
      energy: 48,
      carbon: 3.2,
      detail: "massa da peça × energia de reciclagem por kg",
      energy_missing: [],
      carbon_missing: [],
      energy_reason: null,
      carbon_reason: null,
    },
  ],
  total_energy: 1603.2,
  total_carbon: null,
  energy_dominance: { phase: "uso", label: "Uso", share: 0.62, refusal: null },
  carbon_dominance: {
    phase: null,
    label: null,
    share: null,
    refusal:
      "Sem fase dominante em carbono: Manufatura não pôde ser calculada.",
  },
  // D-216: the waterfall, with the carbon of one phase absent on purpose — the
  // dashed "sem dado" step is the state that deserves an axe pass.
  energy_waterfall: {
    quantity: "energy",
    unit: "MJ",
    steps: [
      { phase: "material", label: "Material", value: 525, start: 0, end: 525, reason: null },
      { phase: "manufatura", label: "Manufatura", value: 27.5, start: 525, end: 552.5, reason: null },
      { phase: "transporte", label: "Transporte", value: 2.7, start: 552.5, end: 555.2, reason: null },
      { phase: "uso", label: "Uso", value: 1000, start: 555.2, end: 1555.2, reason: null },
      { phase: "fim-de-vida", label: "Fim de vida", value: 48, start: 1555.2, end: 1603.2, reason: null },
    ],
    total: { phase: "total", label: "Total", value: 1603.2, start: 0, end: 1603.2, reason: null },
    domain: [0, 1603.2],
  },
  carbon_waterfall: {
    quantity: "carbon",
    unit: "kg de CO₂",
    steps: [
      { phase: "material", label: "Material", value: 31.25, start: 0, end: 31.25, reason: null },
      {
        phase: "manufatura",
        label: "Manufatura",
        value: null,
        start: 31.25,
        end: 31.25,
        reason: "Dados ausentes: co2-processo",
      },
      { phase: "transporte", label: "Transporte", value: 0.204, start: 31.25, end: 31.454, reason: null },
      { phase: "uso", label: "Uso", value: 70, start: 31.454, end: 101.454, reason: null },
      { phase: "fim-de-vida", label: "Fim de vida", value: 3.2, start: 101.454, end: 104.654, reason: null },
    ],
    total: {
      phase: "total",
      label: "Total",
      value: null,
      start: null,
      end: null,
      reason: "Sem total: ao menos uma fase não pôde ser calculada.",
    },
    domain: [0, 104.654],
  },
  energy_unit: "MJ",
  carbon_unit: "kg de CO₂",
  carbon_unit_note: "O carbono sai em kg de CO₂ por declaração.",
  recycling_credit_note:
    "Este documento não abate crédito de reciclagem do total.",
};

const costResult: CostResult = {
  material_id: 1,
  material_name: "Aço 1020",
  part_mass: 2,
  batch_size: 1000,
  write_off_years: 5,
  load_factor: 0.5,
  material_cost_per_mass: 8,
  monetary_unit_note: "Os valores estão em unidade monetária não especificada.",
  costed: [
    {
      process_id: 1,
      process_slug: "fundicao-areia",
      process_name: "Fundição em areia",
      class_name: "Conformação",
      rank: 1,
      terms: {
        material: 20,
        tooling: 12,
        overhead: 7.08,
        capital: 0.95,
        total: 40.03,
        batch_sensitive: 12,
      },
    },
  ],
  uncosted: [
    {
      process_id: 2,
      process_slug: "retificacao",
      process_name: "Retificação",
      missing_slugs: ["custo-ferramental"],
      missing_labels: ["Custo de ferramental dedicado"],
      reason: "Sem dado econômico: Custo de ferramental dedicado",
    },
  ],
};

const solveResult: SolveResult = {
  case: loadCases[0]!,
  inputs: { comprimento: 0.8, rigidez: 200000, constante_apoio: 48 },
  objective: "massa",
  objective_label: "Minimizar massa",
  index_slug: "viga-leve-rigidez",
  index_name: "Viga leve limitada por rigidez",
  index_expression: "sqrt(modulo_young) / densidade",
  structural_factor: 1234.5,
  free_structural_factor: 12.3,
  objective_unit: "kg",
  free_unit: "m**2",
  objective_dimension: "[mass]",
  free_dimension: "[length] ** 2",
  objective_note: null,
  solved: [
    {
      record_id: 1,
      name: "Alumínio 6061",
      class_name: "Metais",
      class_slug: "metais",
      is_demo: false,
      is_own_record: false,
      rank: 1,
      index_value: 3070,
      objective_value: 0.402,
      free_value: 0.00018,
    },
  ],
  excluded: [
    {
      record_id: 2,
      name: "Polímero sem módulo",
      missing_slugs: ["modulo_young"],
      missing_labels: ["Módulo de Young"],
      reason: "Dados ausentes: modulo_young",
    },
  ],
};

// P4: o catálogo de químicas é dado semeado com fonte, e a auditoria monta a
// tela com ele — o painel de proveniência é parte do que axe precisa ver.
const batteryChemistries: BatteryChemistry[] = [
  {
    slug: "lfp",
    name: "LFP (fosfato de ferro-lítio)",
    formula: "LiFePO4",
    nominal_voltage: 3.2,
    specific_energy: 160,
    energy_density: 350,
    specific_power: 1500,
    cycle_efficiency: 0.95,
    cycle_life: 3500,
    cell_cost_per_kwh: 75,
    thermal_safety: "ALTA",
    thermal_runaway_temp_c: 270,
    operating_temp_min_c: -20,
    operating_temp_max_c: 60,
    max_continuous_c_rate: 3,
    peak_c_rate: 5,
    description: "Estabilidade térmica alta.",
    advantages: ["Vida em ciclos longa"],
    limitations: ["Energia específica menor"],
    typical_applications: ["Armazenamento estacionário"],
    citation: "Linden's Handbook of Batteries (4ª ed.)",
    source: "Literatura de baterias (compilação)",
  },
];

const batteryArchetypes: ApplicationArchetype[] = [
  {
    slug: "ve_urbano",
    name: "Veículo elétrico urbano",
    description: "Automóvel de passeio para ciclo misto.",
    target_voltage: 400,
    target_energy_kwh: 50,
    target_power_kw: 120,
    target_dod: 0.85,
    recommended_chemistries: ["lfp"],
    default_cell_capacity_ah: 100,
  },
];

const notebookCitation = {
  number: 1,
  chunk_id: 90,
  source_id: 11,
  source_title: "Aula de aços",
  heading: "Aços",
  page_start: 2,
  page_end: 2,
  excerpt: "O aço carbono tem densidade de 7850 kg/m³.",
};

const notebookSummary = {
  id: 4,
  title: "Materiais estruturais",
  emoji: "📓",
  source_count: 1,
  created_at: "2026-09-25T10:00:00Z",
  updated_at: "2026-09-25T10:00:00Z",
};

const notebookFull = {
  ...notebookSummary,
  chat_goal: "padrao" as const,
  chat_instructions: null,
  response_length: "padrao" as const,
  summary: {
    paragraphs: [{ text: "As fontes tratam de **aços** estruturais.", citations: [1] }],
    citations: [notebookCitation],
    not_found: false,
    withheld: [],
  },
  suggested_questions: ["Qual a densidade do aço?"],
  sources: [
    {
      id: 11,
      kind: "arquivo",
      title: "Aula de aços",
      origin: "aula.pdf",
      status: "pronto",
      error: null,
      char_count: 1800,
      page_count: 4,
      selected: true,
      truncated: false,
      created_at: "2026-09-25T10:00:00Z",
    },
  ],
  notes: [
    {
      id: 5,
      title: "Revisar densidade",
      body: "O aço tem 7850 kg/m³. [1]",
      origin: "chat",
      citations: [notebookCitation],
      created_at: "2026-09-25T10:00:00Z",
      updated_at: "2026-09-25T10:00:00Z",
    },
  ],
  usage: { used: 1, limit: 60, remaining: 59 },
  fetch_usage: { used: 2, limit: 30, remaining: 28 },
  max_sources: 50,
  ai_enabled: true,
  ai_simulated: false,
  ai_notice: "Não envie material sigiloso ou dados pessoais.",
};

const notebookMessages = [
  { id: 1, role: "user" as const, created_at: "2026-09-25T10:01:00Z", text: "Qual a densidade?", answer: null },
  {
    id: 2,
    role: "assistant" as const,
    created_at: "2026-09-25T10:01:01Z",
    text: null,
    answer: {
      paragraphs: [{ text: "O aço tem 7850 kg/m³.", citations: [1] }],
      citations: [notebookCitation],
      not_found: false,
      withheld: [],
    },
  },
];

vi.mock("@/lib/api", async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import("@/lib/api")>()).ApiError,
  // P1-4: a ficha traz a estrela e anota a visita, então toda tela de registro
  // passa por estas quatro. O espaço vazio é o estado honesto aqui — a
  // auditoria é sobre a ficha, não sobre os marcadores.
  getMyRecords: () =>
    Promise.resolve({ favorites: [], recents: [], own_records: [] }),
  // D-132: a home cumprimenta pelo primeiro nome da conta.
  getCurrentUser: () =>
    Promise.resolve({
      id: 1,
      email: "pesquisador@example.com",
      name: "Maria Souza",
      avatar_url: null,
      project_id: 1,
    }),
  addFavorite: () =>
    Promise.resolve({ favorites: [], recents: [], own_records: [] }),
  removeFavorite: () =>
    Promise.resolve({ favorites: [], recents: [], own_records: [] }),
  touchRecent: () => Promise.resolve(undefined),
  getBillingStatus: () =>
    Promise.resolve({
      active: true,
      status: "active",
      current_period_end: null,
      access_mode: "subscription",
      has_access: true,
      can_edit_catalog: true,
    }),
  listMaterials: () => Promise.resolve(materials),
  searchMaterials: () => Promise.resolve({ items: materials, total: materials.length, composition: null }),
  listClasses: () => Promise.resolve(classes),
  listProcesses: () => Promise.resolve(processes),
  listProcessClasses: () => Promise.resolve(processClasses),
  getProcess: () => Promise.resolve(processDetail),
  getProcessClass: () => Promise.resolve(processFamily),
  getClass: () => Promise.resolve(materialFamily),
  listFamilyNotes: () =>
    Promise.resolve([
      {
        slug: materialFamily.slug,
        summary: "Materiais de ligação metálica.",
        body: ["Átomos num arranjo cristalino."],
        when_to_use: ["Peças que carregam carga."],
        watch_out: ["Corrosão."],
        reference: null,
        license: "Texto autoral do projeto MaterialSelect.",
        review_status: "rascunho",
        lang: "pt-BR",
      },
    ]),
  listProcessAttributes: () => Promise.resolve([]),
  listOrdinalProperties: () => Promise.resolve([]),
  listProperties: () => Promise.resolve(properties),
  listPerformanceIndices: () => Promise.resolve(indices),
  listLoadCases: () => Promise.resolve(loadCases),
  estimatePartCost: () => Promise.resolve(costResult),
  listTransportModes: () => Promise.resolve(transportModes),
  listEndOfLifeRoutes: () =>
    Promise.resolve([
      {
        slug: "reciclagem",
        label: "Reciclagem",
        description: "O material volta como matéria-prima equivalente.",
        energy_property: "energia_reciclagem",
        carbon_property: "co2_reciclagem",
        materials_with_factor: 3,
      },
      {
        slug: "aterro",
        label: "Aterro",
        description: "A peça é enterrada.",
        energy_property: "energia_aterro",
        carbon_property: "co2_aterro",
        materials_with_factor: 0,
      },
    ]),
  listSynthesisKinds: () => Promise.resolve(synthesisKinds),
  previewSynthesis: () => Promise.resolve(synthesisPreview),
  createSynthesis: () =>
    Promise.resolve({
      ...synthesisPreview,
      material_id: 9,
      material_name: "Compósito",
    }),
  getDefaults: async () => (await import("@/lib/defaults.fixture")).defaultsFixture,
  runEcoAudit: () => Promise.resolve(ecoResult),
  compareEcoAudits: () => new Promise(() => {}),
  listBatteryChemistries: () => Promise.resolve(batteryChemistries),
  listBatteryArchetypes: () => Promise.resolve(batteryArchetypes),
  designBatteryPack: () => Promise.resolve(null),
  compareBatteries: () => Promise.resolve(null),
  getBatteryChemistry: () => Promise.resolve(batteryChemistries[0]),
  solveBrief: () => Promise.resolve(solveResult),
  getPropertyMap: () => Promise.resolve(propertyMap),
  // D-213: the classic charts and the movable line of /app/mapas.
  listMapPresets: () => Promise.resolve([]),
  moveIndexLine: () => Promise.resolve(null),
  getComparison: () => Promise.resolve(comparison),
  getMaterial: () => Promise.resolve(materialDetail),
  // D-106: the sheet's "Curvas" section, audited with a figure drawn.
  listMaterialCurves: () => Promise.resolve(curveList),
  getMaterialCurve: () => Promise.resolve(stressStrain),
  curveExportUrl: (id: number, curveId: number, format: string) => `#${id}-${curveId}-${format}`,
  // ORD-a: the sheet's ordinal section, audited with the three states written.
  getMaterialOrdinals: () => Promise.resolve(ordinalValues),
  // D-108: "Mudanças entre releases", audited with one record open.
  listCatalogReleases: () => Promise.resolve(releaseList),
  getReleaseDiff: () => Promise.resolve(releaseDiff),
  getReleaseDiffRecord: () => Promise.resolve(steelItem),
  releaseDiffExportUrl: (base: string, target: string, format: string) =>
    `#${base}-${target}-${format}`,
  getChart: () => Promise.resolve(chart),
  listStudies: () => Promise.resolve(studies),
  getDashboardOverview: () => Promise.resolve(overview),
  getDashboardDistribution: () => Promise.resolve(distribution),
  // D-193: the overview tab also reads the composition and the processes.
  getDashboardComposition: () =>
    Promise.resolve({
      filters: { class_slug: null, subclasses: [], level: 3, demo: "todos", materials: 2 },
      width: 160,
      height: 90,
      cells: [
        { key: "c:metais", depth: 0, class_slug: "metais", class_name: "Metais", subclass: null, count: 2, share_pct: 100, x0: 0, y0: 0, x1: 160, y1: 90 },
        { key: "s:metais:Aços", depth: 1, class_slug: "metais", class_name: "Metais", subclass: "Aços", count: 2, share_pct: 100, x0: 0, y0: 0, x1: 160, y1: 90 },
      ],
    }),
  getDashboardProcesses: () =>
    Promise.resolve({
      filters: { class_slug: null, subclasses: [], level: 3, demo: "todos", materials: 2 },
      processes: 0,
      families: [],
      by_process: [],
      by_material_class: [],
      materials_with_process: 0,
      materials_without_process: 2,
    }),
  dashboardExportUrl: () => "http://api/api/dashboard/export.csv",
  deactivateMaterial: () => Promise.resolve(),
  // D-97: the search well in the sources panel reads what is switched on.
  getSourceCapabilities: () =>
    Promise.resolve({
      link: { enabled: true, reason: null },
      youtube: { enabled: true, reason: null },
      openalex: { enabled: false, reason: "Sem chave do OpenAlex." },
      wikipedia: { enabled: true, reason: null },
      web: { enabled: false, reason: "Busca na web desligada." },
    }),
  searchSources: vi.fn(),
  addExternalSource: vi.fn(),
  // Saved charts endpoints (B7)
  listSavedCharts: () => Promise.resolve([]),
  getSavedChart: () => Promise.resolve(null),
  createSavedChart: () => Promise.resolve(null),
  deleteSavedChart: () => Promise.resolve(),
  // The selection wizard and the import wizard start empty and only reach these
  // on a user action; they exist so the module's shape is complete.
  getStudy: () => Promise.resolve(null),
  createStudy: () => Promise.resolve(studies[0]),
  deleteStudy: () => Promise.resolve(),
  evaluateIndex: () => Promise.resolve(null),
  runSelection: () => Promise.resolve(null),
  runStudy: () => Promise.resolve(null),
  // D-250: the Comparar's "último estudo executado" and the panel's history.
  getLatestSelectionRun: () => Promise.resolve(null),
  getDashboardReleases: () => Promise.resolve({ demo: "todos", points: [] }),
  // D-210: the light funnel, the ready-made studies and the run comparison.
  previewFunnel: () =>
    Promise.resolve({
      universe: "material",
      initial_count: 3,
      combinator: "AND",
      final_count: 2,
      funnel: [{ label: "Densidade definido", operator: "exists", passed: 2, remaining: 2 }],
      stages: [],
    }),
  listStudyTemplates: () =>
    Promise.resolve([
      {
        slug: "viga-leve-rigida",
        name: "Viga leve e rígida",
        summary: "Viga em flexão com rigidez especificada: o mínimo de massa.",
        function_text: "Viga em flexão",
        objective_text: "Minimizar a massa",
        design_constraint: "Rigidez à flexão especificada; comprimento fixo",
        free_variables: ["área da seção"],
        universe: "material",
        stages: [],
        index: { name: "Viga leve", expression: "sqrt(modulo_young) / densidade", goal: "maximize" },
        index_slug: null,
        criteria: [{ key: "__index__", weight: 1, direction: null }],
        reference: "Ashby",
        available: true,
        missing_properties: [],
      },
      {
        slug: "trocador-de-calor",
        name: "Trocador de calor",
        summary: "Parede fina que conduz calor entre dois fluidos.",
        function_text: "Parede de trocador de calor",
        objective_text: "Maximizar o fluxo de calor",
        design_constraint: "Suportar a diferença de pressão",
        free_variables: ["espessura da parede"],
        universe: "material",
        stages: [],
        index: { name: "Trocador", expression: "condutividade_termica * limite_escoamento", goal: "maximize" },
        index_slug: null,
        criteria: [{ key: "__index__", weight: 1, direction: null }],
        reference: "Ashby",
        available: false,
        missing_properties: ["condutividade_termica"],
      },
    ]),
  diffRuns: () => Promise.resolve(null),
  getAIStatus: () => Promise.resolve(aiStatus),
  explainStudy: () => Promise.resolve(null),
  listImports: () => Promise.resolve([]),
  listImportTemplates: () => Promise.resolve([]),
  importTemplateUrl: () => "http://api.test/api/imports/modelo.csv",
  createImportTemplate: () => Promise.resolve(null),
  uploadImportFile: () => Promise.resolve(null),
  previewImportSheet: () => Promise.resolve(null),
  validateImport: () => Promise.resolve(null),
  commitImport: () => Promise.resolve(null),
  cancelImport: () => Promise.resolve(null),
  rollbackImport: () => Promise.resolve(null),
  catalogueExportUrl: (format: string) => `#${format}`,
  downloadCatalogueFile: vi.fn(),
  studyExportUrl: (id: number, format: string) => `#${id}-${format}`,
  studyFileUrl: (id: number) => `#${id}-json`,
  studyLaudoUrl: (id: number) => `#${id}-laudo`,
  materialExportUrl: (
    id: number,
    format: string,
    _unitChoices?: Record<string, string>,
  ) => `#${id}-${format}`,
  withUnits: (path: string) => path,
  // D-104: a ficha tem o "Exportar ▾" do cartão CAE; a auditoria não baixa nada.
  downloadCaeCard: vi.fn(),
  opensInBrowser: (format: string) => format === "html",
  // The write side of the catalogue. No audit below mounts a form that calls
  // any of it, and it is here anyway: a Vitest mock fails on *property access*,
  // not on call, so an export left out does not fail where it is used — it
  // throws mid-render of whatever component merely imported it.
  createMaterial: () => Promise.resolve(materialDetail),
  updateMaterial: () => Promise.resolve(materialDetail),
  replaceMaterialValues: () => Promise.resolve(materialDetail),
  createClass: () => Promise.resolve(classes[0]),
  updateClass: () => Promise.resolve(classes[0]),
  deleteClass: () => Promise.resolve(),
  createProperty: () => Promise.resolve(properties[0]),
  updateProperty: () => Promise.resolve(properties[0]),
  deleteProperty: () => Promise.resolve(),
  // D-92: os cadernos. Um caderno com uma fonte, o guia escrito (com citação)
  // e uma resposta na conversa — os três painéis cheios, que é onde moram os
  // rótulos que a auditoria confere.
  listNotebooks: () => Promise.resolve([notebookSummary]),
  listNotebookTemplates: () => Promise.resolve([]),
  createNotebook: () => Promise.resolve(notebookFull),
  getNotebook: () => Promise.resolve(notebookFull),
  updateNotebook: () => Promise.resolve(notebookFull),
  deleteNotebook: () => Promise.resolve(),
  listNotebookMessages: () => Promise.resolve(notebookMessages),
  askNotebook: () => Promise.resolve(null),
  summarizeNotebook: () => Promise.resolve(notebookFull),
  clearNotebookMessages: () => Promise.resolve(),
  addNotebookText: () => Promise.resolve(null),
  addNotebookAppSource: () => Promise.resolve(null),
  uploadNotebookSource: () => Promise.resolve(null),
  getNotebookSource: () => Promise.resolve(null),
  updateNotebookSource: () => Promise.resolve(null),
  selectAllNotebookSources: () => Promise.resolve([]),
  deleteNotebookSource: () => Promise.resolve(),
  addNotebookNote: () => Promise.resolve(null),
  updateNotebookNote: () => Promise.resolve(null),
  deleteNotebookNote: () => Promise.resolve(),
  saveAnswerAsNote: () => Promise.resolve(null),
  // D-94: the Studio with one artifact of each tool, one running and one
  // failed — every state the list and the viewers can be in.
  getStudioCatalog: async () =>
    (await import("@/components/notebooks/studio/__fixtures__/studio")).studioCatalog,
  listStudio: async () =>
    (await import("@/components/notebooks/studio/__fixtures__/studio")).studioList,
  getStudioArtifact: async (_id: number, artifactId: number) =>
    (await import("@/components/notebooks/studio/__fixtures__/studio")).artifactById(artifactId),
  createStudioArtifact: () => Promise.resolve(null),
  renameStudioArtifact: () => Promise.resolve(null),
  deleteStudioArtifact: () => Promise.resolve(),
  saveStudioArtifactAsNote: () => Promise.resolve(null),
  studioExportUrl: () => "#",
}));

// Imported after the mocks so each page picks them up.
const { HomeView } = await import("@/components/home/HomeView");
const { HomeFeed } = await import("@/components/home/HomeFeed");
const { default: CatalogPage } = await import("./catalogo/CatalogView");
const { default: ReleaseChangesPage } = await import("./catalogo/releases/page");
const { default: MapsPage } = await import("./mapas/page");
const { default: ComparePage } = await import("./comparar/page");
// D-282: the page is a server component that warms the cache; the screen is the client view.
const { default: MaterialPage } = await import("./materiais/[id]/MaterialSheet");
const { default: StylePage } = await import("./estilo/page");
const { default: DashboardPage } = await import("./painel/page");
const { default: SelectionPage } = await import("./selecao/page");
const { default: ImportPage } = await import("./importar/page");
const { default: ProcessesPage } = await import("./processos/ProcessesView");
const { default: ProcessDetailPage } = await import("./processos/[slug]/ProcessView");
const { default: ProcessFamilyPage } =
  await import("./processos/familia/[slug]/page");
const { default: MaterialFamilyPage } = await import("./catalogo/[slug]/page");
const { default: MyRecordsPage } = await import("./meus-registros/page");
const { default: SolverPage } = await import("./dimensionar/page");
const { default: CostPage } = await import("./custo/page");
const { default: EcoPage } = await import("./eco/page");
const { default: SynthesisPage } = await import("./sintetizar/page");
const { default: BatteryPage } = await import("./baterias/page");
const { default: NotebooksPage } = await import("./cadernos/page");
const { default: NotebookPage } = await import("./cadernos/[id]/page");

function makeClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function wrap(node: ReactNode, client: QueryClient) {
  return <QueryClientProvider client={client}>
      <SnackbarProvider>{node}</SnackbarProvider>
    </QueryClientProvider>;
}

/**
 * Mount a route, wait for the marker that proves it finished loading — an axe
 * run over a spinner proves nothing — and report every violation at once.
 *
 * The marker is a heading rather than free text: a figure's title also appears
 * in the `<caption>` of the data table it now carries, so plain text matches
 * twice on exactly the screens this file exists to check.
 */
async function auditRoute(node: ReactNode, settled: RegExp | string) {
  const client = makeClient();
  const { container } = render(wrap(node, client));
  await screen.findByRole("heading", { name: settled });
  // The marker proves the screen rendered; it does not prove every request
  // behind it has landed. The import wizard keeps three in flight whose data
  // only reaches the DOM in a later step, so they were still resolving when the
  // test ended — React said so, and axe had audited a screen mid-settle.
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await expectClean(container);
}

async function expectClean(container: Element) {
  const violations = await findA11yViolations(container);
  expect(violations, describeViolations(violations)).toHaveLength(0);
}

describe("acessibilidade das telas principais", () => {
  beforeEach(() => {
    nav.query = "";
    // The notebook keeps its open Studio item in the address (D-218): one audit must not open the next one's.
    window.history.replaceState(null, "", "/");
  });

  it("início", async () => {
    await auditRoute(<HomeView feed={<HomeFeed />} />, ptBR.home.composer.title);
  });

  it("catálogo", async () => {
    await auditRoute(<CatalogPage />, ptBR.catalog.title);
  });

  it("catálogo: mudanças entre releases, com um registro aberto", async () => {
    nav.query =
      "base=catalogo-demo-r1&alvo=catalogo-demo-r2&tabela=MaterialUniverse&registro=demo-002";
    await auditRoute(<ReleaseChangesPage />, ptBR.releases.title);
    await screen.findByRole("table", {
      name: ptBR.releases.changesCaption("Aço Demo Inoxidável"),
    });
  });

  it("mapas", async () => {
    // The figure heading carries its kind before its axes (the D-80 eyebrow).
    await auditRoute(<MapsPage />, new RegExp(`^${ptBR.map.figure}\\b.*×`));
  });

  // D-221: on a wide window the inspector's drawing sections start open
  // beside the map (the narrow-window folds are pinned in mapas.test.tsx).
  it("mapas: inspetor com as seções de desenho abertas em tela larga", async () => {
    render(wrap(<MapsPage />, makeClient()));
    const appearance = await screen.findByRole("button", { name: ptBR.map.inspectorParts.appearance });
    expect(appearance).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox", { name: ptBR.map.axisX })).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: new RegExp(`^${ptBR.map.axisX} — `) }),
    ).toBeInTheDocument();
  });

  it("comparador, na tabela e numa figura", async () => {
    // With no materials chosen the page is an empty state, which is not the
    // screen worth auditing.
    nav.query = "materiais=1,2";
    const user = userEvent.setup();
    const client = makeClient();
    const { container } = render(wrap(<ComparePage />, client));

    // Settle the query before looking for anything, the way `auditRoute` does.
    // This block was the one route audit that raced a promise with a DOM find
    // instead: the row appears only once the comparison resolves, so under a
    // loaded runner the default find timeout could expire while the screen was
    // still on "Comparando…" — which is exactly how it failed in CI on a
    // backend-only commit. Waiting on the query is deterministic; waiting on
    // the DOM to catch up is a race that a faster machine merely hides.
    await waitFor(() => expect(client.isFetching()).toBe(0));
    await screen.findByRole("rowheader", { name: /Aço 1020/ });
    await expectClean(container);

    // And again in a chart mode, where what a reader gets is the data table.
    await user.click(screen.getByRole("tab", { name: ptBR.compare.viewBars }));
    await screen.findByRole("heading", { name: ptBR.compare.figure });
    await expectClean(container);
  });

  // D-86: materials are found by search, and only the chosen ones are on screen.
  it("comparador: a busca adiciona, o chip remove, e os passos seguintes esperam", async () => {
    const user = userEvent.setup();
    const { container } = render(wrap(<ComparePage />, makeClient()));

    const search = await screen.findByRole("combobox", { name: ptBR.compare.addMaterial });
    expect(screen.getByText(ptBR.compare.noneChosen)).toBeInTheDocument();
    // Nothing to compare yet: steps 2 and 3 say what they wait for.
    expect(screen.getAllByText(ptBR.compare.lockedUntilMaterial)).toHaveLength(2);
    expect(screen.queryByRole("tab")).toBeNull();

    await user.type(search, "ceramicas");
    await user.keyboard("{Enter}");

    const chosen = screen.getByRole("list", { name: ptBR.compare.chosenMaterials });
    expect(chosen).toHaveTextContent("Alumina");
    // The search is empty again and no longer offers what was just chosen.
    expect(search).toHaveValue("");
    await user.click(search);
    expect(screen.queryByRole("option", { name: /Alumina/ })).toBeNull();
    await user.keyboard("{Escape}");

    await screen.findByRole("tab", { name: ptBR.compare.viewTable });
    await expectClean(container);

    await user.click(
      screen.getByRole("button", { name: `${ptBR.compare.removeMaterial}: Alumina` }),
    );
    expect(screen.getByText(ptBR.compare.noneChosen)).toBeInTheDocument();
  });

  it("ficha do material", async () => {
    await auditRoute(<MaterialPage />, ptBR.detail.position);
  });

  // D-214: the sheet opens with its long blocks folded and only mounts them once
  // opened, so the audit above sees the folded page. This one opens every folded
  // section (and the map, which asks for its figure then) and audits what appears.
  it("ficha do material, com todas as seções abertas", async () => {
    const user = userEvent.setup();
    const client = makeClient();
    const { container } = render(wrap(<MaterialPage />, client));
    await screen.findByRole("heading", { name: ptBR.detail.position });
    for (const id of ["semelhantes", "mapa", "equivalencias", "ordinais", "curvas"]) {
      const summary = container.querySelector(`#${id} > details > summary`);
      expect(summary, id).not.toBeNull();
      await user.click(summary as HTMLElement);
    }
    await waitFor(() => expect(client.isFetching()).toBe(0));
    await expectClean(container);
  });

  it("sistema de design", async () => {
    await auditRoute(<StylePage />, ptBR.styleGuide.title);
  });

  // The three screens below were outside this file until the sweep that added
  // them, which is precisely why they are here: the panel is the densest page
  // in the product, and the selection and import wizards are the two longest
  // keyboard paths a reader has to walk.
  it("painel", async () => {
    await auditRoute(<DashboardPage />, ptBR.dashboard.title);
  });

  it("seleção", async () => {
    await auditRoute(<SelectionPage />, ptBR.selection.title);
  });

  it("importação", async () => {
    await auditRoute(<ImportPage />, ptBR.importer.title);
  });

  // P1-4: the browse screens. The datasheet is where a provenance trigger sits
  // next to a written absence, and the family page is where the trail lives —
  // both are patterns the rest of the product reuses.
  it("processos", async () => {
    await auditRoute(<ProcessesPage />, ptBR.processes.title);
  });

  it("ficha do processo", async () => {
    // O marcador é o `h1` da página — o nome do processo —, não um parágrafo:
    // `auditRoute` espera um heading, e esperar por texto solto auditaria a
    // tela antes de ela ter terminado de chegar.
    await auditRoute(<ProcessDetailPage />, "Fundição");
  });

  it("família de processo", async () => {
    await auditRoute(<ProcessFamilyPage />, "Conformação");
  });

  it("família de material", async () => {
    await auditRoute(<MaterialFamilyPage />, "Metais");
  });

  // P1-4: o espaço do usuário. Auditado com as três listas **vazias**, que é o
  // caminho que a D-24 governa: ausência escrita, nunca painel em branco — e é
  // justamente o estado que um teste de conteúdo tenderia a pular.
  it("meus registros", async () => {
    await auditRoute(<MyRecordsPage />, ptBR.myRecords.title);
  });

  // D-92: a lista e o caderno com os três painéis cheios — guia com citação,
  // uma resposta, uma nota e as nove ferramentas do Estúdio (todas ativas
  // desde a D-98).
  it("cadernos", async () => {
    await auditRoute(<NotebooksPage />, ptBR.notebooks.title);
  });

  it("caderno, nos três painéis", async () => {
    await auditRoute(<NotebookPage />, ptBR.notebooks.panels.studio);
  });

  // D-94: each viewer the Studio opens in its panel — the table (headers and
  // written absence), the quiz (answered, so the verdict and the explanation
  // are on screen), the mind map in both views — and the "Criar …" modal.
  // D-98 adds the audio (jsdom has no voice, so the transcript with the
  // written reason), the video, the deck and the infographic.
  it.each([
    ["tabela", "Densidades", null],
    ["teste respondido", "Teste — aços", "2700 kg/m³"],
    ["mapa mental", "Mapa — aços", null],
    ["mapa mental como lista", "Mapa — aços", ptBR.notebooks.studio.viewList],
    ["cartões", "Cartões — aços", ptBR.notebooks.studio.flip],
    ["relatório", "Guia de estudo — aços", null],
    ["resumo em áudio", "Conversa — aços", null],
    ["resumo em vídeo", "Vídeo — aços", null],
    ["apresentação de slides", "Slides — aços", null],
    ["infográfico", "Infográfico — aços", null],
  ])("caderno, com %s do Estúdio aberto", async (_what, title, click) => {
    const client = makeClient();
    const user = userEvent.setup();
    const { container } = render(wrap(<NotebookPage />, client));
    await user.click(
      await screen.findByRole("button", { name: ptBR.notebooks.studio.open(title) }),
    );
    await screen.findByRole("heading", { name: title });
    if (click) await user.click(screen.getByRole("button", { name: new RegExp(click) }));
    if (click === ptBR.notebooks.studio.flip || click === "2700 kg/m³") {
      await user.click(
        screen.getByRole("button", {
          name: click === "2700 kg/m³" ? ptBR.notebooks.studio.explain : ptBR.notebooks.studio.flip,
        }),
      );
    }
    await waitFor(() => expect(client.isFetching()).toBe(0));
    await expectClean(container);
  });

  it("caderno, com o modal Criar relatório", async () => {
    const client = makeClient();
    const user = userEvent.setup();
    render(wrap(<NotebookPage />, client));
    const tile = await screen.findByRole("button", {
      name: new RegExp(ptBR.notebooks.studioTools.report),
    });
    await waitFor(() => expect(tile).not.toHaveAttribute("aria-disabled"));
    await user.click(tile);
    await screen.findByRole("heading", { name: ptBR.notebooks.studio.createTitle.report });
    await user.click(
      screen.getByRole("button", { name: ptBR.notebooks.studio.editTemplate("Guia de estudo") }),
    );
    await expectClean(document.body);
  });

  // P2: sem caso escolhido a tela é um <select> e nada mais — auditá-la ali
  // não tocaria no formulário de projeto, na derivação nem na tabela, que é
  // onde moram os rótulos. O caso não vem pré-escolhido de propósito (escolher
  // por alguém qual é o problema seria o oposto do que o Finder serve), então
  // o teste escolhe, como um leitor escolheria.
  it("dimensionar, com o caso escolhido e o formulário montado", async () => {
    const client = makeClient();
    const { container } = render(wrap(<SolverPage />, client));
    await screen.findByRole("heading", { name: ptBR.solver.title });
    await waitFor(() => expect(client.isFetching()).toBe(0));

    await userEvent.selectOptions(
      await shadowScreen.findByShadowRole("combobox", {
        name: ptBR.solver.caseLabel,
      }),
      "viga-rigidez",
    );
    await screen.findByRole("heading", { name: ptBR.solver.inputsStep });
    await expectClean(container);
  });

  // P3: o formulário já monta sem interação (o material vem do catálogo), e é
  // com ele na tela que a auditoria vale.
  it("custo da peça", async () => {
    await auditRoute(<CostPage />, ptBR.cost.briefStep);
  });

  // P3: mesma razão — o formulário monta sozinho, e a auditoria vale com ele na
  // tela. O resultado tem uma fase sem carbono, então o rótulo escrito que
  // substitui a célula vazia entra na varredura.
  it("auditoria ambiental", async () => {
    await auditRoute(<EcoPage />, ptBR.eco.productStep);
  });

  // P3: a tela monta com o primeiro tipo escolhido e o aviso do princípio 1 na
  // frente; é com ela assim que a auditoria vale.
  it("sintetizar material", async () => {
    await auditRoute(<SynthesisPage />, ptBR.synthesis.kindStep);
  });

  // P4: a tela monta com os requisitos preenchidos e o arquétipo escolhido, e
  // é assim que vale auditar — os três fatores de empacotamento, o seletor de
  // química e a tabela comparativa só existem com o formulário montado.
  it("dimensionar bateria", async () => {
    await auditRoute(<BatteryPage />, ptBR.battery.title);
  });

  // What `/` renders (D-86). The one route in this file that isn't under
  // `/app`: no session, no query client, no API stubbing — a plain server
  // component. The sales showcase it once sat beside was removed in D-202.
  it("capa de início (/)", async () => {
    const { container } = render(<StartScreen />);
    // D-236b: the hero asks the Início's question; the name is in the bar above.
    await screen.findByRole("heading", { level: 1, name: ptBR.auth.landing.heroQuestion });
    for (const link of screen.getAllByRole("link", { name: ptBR.home.start })) {
      expect(link).toHaveAttribute("href", "/app/selecao");
    }
    await expectClean(container);
  });
});
