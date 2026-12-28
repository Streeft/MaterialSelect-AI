// Typed client for the MaterialSelect backend.
// Base URL comes from NEXT_PUBLIC_API_URL (default: http://localhost:8000).

import type {
  SourceReference,
  SourceRecord,
  FunnelPreview,
  FunnelPreviewRequest,
  RunDiff,
  RunDiffRequest,
  LatestRun,
  SavedRun,
  SavedRunCreated,
  StudyTemplate,
  ExpressionDescription,
  ExpressionPalette,
  ExpressionUniverse,
  AhpWeightsIn,
  AhpWeightsOut,
  AIDiagnostico,
  SuggestRequest,
  SuggestTool,
  SuggestionsOut,
  AIStatus,
  AgentTurnRequest,
  AgentTurnResponse,
  ApplicationArchetype,
  BatteryChemistry,
  RagoneResult,
  BatteryComparisonRequest,
  BatteryComparisonResult,
  BillingStatus,
  FamilyNoteEntry,
  GlossaryEntry,
  ChartData,
  CheckoutSession,
  CatalogRelease,
  CommitResult,
  Comparison,
  ComparisonRequest,
  CostCurves,
  CostCurvesRequest,
  CostRequest,
  CostResult,
  CurrentUser,
  DefaultsResult,
  Curve,
  CurveScale,
  CurveValue,
  DashboardActivity,
  DashboardComposition,
  DashboardCorrelation,
  DashboardCorrelationByClass,
  DashboardFilters,
  DashboardOverview,
  DashboardProcesses,
  DashboardPropertyStats,
  DashboardReleaseHistory,
  DashboardSection,
  DashboardSources,
  DashboardTop,
  EcoAuditRequest,
  EndOfLifeRouteInfo,
  EcoAuditResult,
  EcoComparisonRequest,
  EcoComparisonResult,
  Explanation,
  MaterialEquivalences,
  ReleaseDiff,
  ReleaseDiffItem,
  ReleaseRecordStatus,
  ReleaseUniverse,
  ImportJobOut,
  ImportMapping,
  ImportTemplate,
  IndexResult,
  LoadCase,
  MaterialClass,
  MaterialClassIn,
  MaterialCurves,
  MaterialCreate,
  MaterialOrdinalValues,
  MaterialDetail,
  MaterialListItem,
  MaterialSearch,
  MaterialUpdate,
  CompositionEntryIn,
  CurveIn,
  CurveKindSpec,
  CurveSummary,
  DesignationIn,
  MyRecords,
  Notebook,
  NotebookChat,
  NotebookMessage,
  NotebookNote,
  NotebookTemplate,
  NotebookTemplateId,
  NotebookSearch,
  NotebookSearchRequest,
  NotebookSource,
  NotebookSourceCapabilities,
  NotebookSourceDetail,
  NotebookSummary,
  NotebookUpdate,
  NotebookExternalSourceRequest,
  NotebookYoutubeResult,
  NotebookYoutubeSourceRequest,
  StudioArtifact,
  StudioCatalog,
  StudioExport,
  StudioList,
  StudioRequest,
  PerformanceIndex,
  PlanRequest,
  PlanRunRequest,
  PlanRunResponse,
  PortalSession,
  MaterialClassDetail,
  PackDesignRequest,
  PackDesignResult,
  ProjectPlan,
  Process,
  ProcessAttribute,
  ProcessClass,
  ProcessClassDetail,
  ProcessDetail,
  ProcessIn,
  ProcessMatrix,
  OrdinalProperty,
  OrdinalScale,
  OrdinalScaleUpdate,
  PropertyDefinition,
  PropertyDefinitionIn,
  PropertyDistribution,
  PropertyMap,
  IndexLineOut,
  IndexLineRequest,
  MapBoxOut,
  MapBoxRequest,
  MapPreset,
  PropertyMapRequest,
  PropertyValueIn,
  RunRequest,
  RunResult,
  SavedChart,
  SavedChartIn,
  SavedView,
  SavedViewIn,
  SavedViewPatch,
  SavedViewScope,
  SavedChartListItem,
  Similar,
  SimilarRequest,
  SolveRequest,
  SolveResult,
  SynthesisKindInfo,
  SynthesisPreview,
  SynthesisRequest,
  SynthesisResult,
  SweepRequest,
  SweepResult,
  StudyDetail,
  StudyIn,
  StudySummary,
  TransportMode,
  Universe,
  UploadResult,
  ValidationReport,
  WeightsPreview,
  WeightsPreviewRequest,
} from "./types";
import { clearPlanMemory } from "./ai/planMemory";

/**
 * Where the API lives, from the browser's point of view.
 *
 * An **empty string is a meaningful value**, not a missing one: it makes every
 * call below relative (`/api/materiais`), which is what the same-origin proxy
 * deployment needs — `next.config.mjs` rewrites `/api/*` to the real API, so
 * the browser only ever talks to the frontend's own origin and the session
 * cookie stays first-party. See docs/13-deploy.md.
 *
 * Hence `??` and not `||`: the latter would treat "" as absent and fall back to
 * localhost, sending the deployed frontend at the developer's own machine.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Seconds the server asked to wait (`Retry-After` on a 503 or 429), when it said. */
    public readonly retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** `Retry-After` in seconds; the HTTP-date form and anything unreadable are `null`. */
export function readRetryAfter(value: string | null): number | null {
  if (value === null || !/^\s*\d+\s*$/.test(value)) return null;
  return Number.parseInt(value, 10);
}

/**
 * The readable part of a FastAPI error body: a string `detail` as is, or — for
 * a 422 — each validation entry as `field: message`. Without the second form
 * every validation failure reached the screen as "Falha na requisição /path",
 * which names the URL and hides the one field that was wrong.
 */
export function readErrorDetail(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (!Array.isArray(detail)) return null;
  const lines = detail
    .map((entry) => {
      if (typeof entry !== "object" || entry === null) return null;
      const { loc, msg } = entry as { loc?: unknown; msg?: unknown };
      if (typeof msg !== "string") return null;
      const field = Array.isArray(loc)
        ? loc.filter((part) => part !== "body").join(".")
        : "";
      return field ? `${field}: ${msg}` : msg;
    })
    .filter((line): line is string => line !== null);
  return lines.length > 0 ? lines.join("; ") : null;
}

/** Extract a human-readable error message from a failed response body. */
async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown };
    const detail = readErrorDetail(body.detail);
    if (detail) return detail;
  } catch {
    // non-JSON body; use the fallback
  }
  return fallback;
}

/**
 * For the lists the API serves with an `ETag` (D-223): the browser keeps the
 * body and asks again with `If-None-Match`; a 304 costs no download. When to
 * ask is still React Query's call (`lib/queryClient.ts`), never the HTTP cache's.
 */
const REVALIDATE: RequestInit = { cache: "no-cache" };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...init?.headers,
      },
      credentials: "include",
      cache: init?.cache ?? "no-store",
    });
  } catch (cause) {
    // An aborted request (a cancelled query) is not a network failure: let it through.
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    // Nothing answered. Status 0 is how `describeApiError` knows (D-200).
    throw new ApiError("Falha de rede", 0);
  }
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, `Falha na requisição ${path}`),
      res.status,
      readRetryAfter(res.headers?.get?.("Retry-After") ?? null),
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// --- Auth -------------------------------------------------------------------

export function getCurrentUser(): Promise<CurrentUser> {
  return request<CurrentUser>(`/api/auth/me`);
}

export async function logout(): Promise<void> {
  await request<void>(`/api/auth/logout`, { method: "POST" });
  // D-251: the proposal of the project assistant is this reader's, kept in the tab.
  clearPlanMemory();
}

/** For a plain `<a href>` — a full-page redirect into Google, not a fetch. */
export function googleLoginUrl(): string {
  return `${API_URL}/api/auth/google/login`;
}

// --- Materials ------------------------------------------------------------

export function listMaterials(search?: string): Promise<MaterialListItem[]> {
  const query =
    search && search.trim()
      ? `?search=${encodeURIComponent(search.trim())}`
      : "";
  return request<MaterialListItem[]>(`/api/materials${query}`);
}

/**
 * The catalogue search with what it knows besides the rows (D-55, D-105).
 *
 * Same matching as `listMaterials`; this one also carries, when the query asks
 * about composition (`comp:`), the rule that ran and how many materials were
 * left out for lack of data — the catalogue screen states both.
 */
export function searchMaterials(query?: string | CatalogQuery): Promise<MaterialSearch> {
  return request<MaterialSearch>(`/api/materials/busca${catalogQueryString(query)}`);
}

/**
 * D-217: one catalogue question — the text, the chips, the order and the page.
 * Every field is optional; an omitted `limit` brings every match, as before.
 */
export interface CatalogQuery {
  q?: string;
  classe?: string | null;
  subclasse?: string | null;
  qualidade?: "complete" | "gaps" | "measured" | "referenced" | null;
  demo?: boolean | null;
  /** `relevancia`, `nome`, `classe` or a property slug (absent values last). */
  ordenar?: string;
  direcao?: "asc" | "desc";
  limit?: number;
  offset?: number;
  facetas?: boolean;
  /** D-298: each row brings density, modulus and yield, as an envelope shows them. */
  resumo?: boolean;
  /** D-309: brings the crystals computed by DFT. */
  calculados?: boolean;
}

/** The query string of a `CatalogQuery`; a plain string is the old `q` alone. */
export function catalogQueryString(query?: string | CatalogQuery): string {
  const spec: CatalogQuery = typeof query === "string" ? { q: query } : (query ?? {});
  const params = new URLSearchParams();
  const text = spec.q?.trim();
  if (text) params.set("q", text);
  if (spec.classe) params.set("classe", spec.classe);
  if (spec.subclasse) params.set("subclasse", spec.subclasse);
  if (spec.qualidade) params.set("qualidade", spec.qualidade);
  if (spec.demo !== undefined && spec.demo !== null) params.set("demo", String(spec.demo));
  if (spec.ordenar && spec.ordenar !== "relevancia") params.set("ordenar", spec.ordenar);
  if (spec.direcao === "desc") params.set("direcao", "desc");
  if (spec.limit !== undefined) params.set("limit", String(spec.limit));
  if (spec.offset) params.set("offset", String(spec.offset));
  if (spec.facetas) params.set("facetas", "true");
  if (spec.resumo) params.set("resumo", "true");
  if (spec.calculados) params.set("calculados", "true");
  const out = params.toString();
  return out ? `?${out}` : "";
}

/**
 * Serializa a escolha de unidade de leitura para a URL (D-70).
 *
 * O formato é o que o backend lê em `parse_choices`: `slug:unidade`, separados
 * por vírgula. Um mapa vazio devolve `""` e a requisição sai sem o parâmetro —
 * que é "leia pela convenção de cada grandeza".
 */
export function unitChoicesParam(choices: Record<string, string>): string {
  const pairs = Object.entries(choices).filter(([, unit]) => Boolean(unit));
  if (pairs.length === 0) return "";
  return pairs.map(([slug, unit]) => `${slug}:${unit}`).join(",");
}

export function withUnits(path: string, choices?: Record<string, string>): string {
  const value = unitChoicesParam(choices ?? {});
  if (!value) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}unidades=${encodeURIComponent(value)}`;
}

export function getMaterial(
  id: number,
  unitChoices?: Record<string, string>,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(
    withUnits(`/api/materials/${id}`, unitChoices),
  );
}

// --- Declared equivalences (D-115) ------------------------------------------

/** What a source declares equivalent to this material's designations. */
export function listMaterialEquivalences(materialId: number): Promise<MaterialEquivalences> {
  return request<MaterialEquivalences>(`/api/materials/${materialId}/equivalencias`);
}

// --- Material curves (D-106) -----------------------------------------------

/** The material's curves, with a count for every kind — zero included. */
export function listMaterialCurves(materialId: number): Promise<MaterialCurves> {
  return request<MaterialCurves>(`/api/materials/${materialId}/curvas`);
}

/** The reader's choices for one curve: units per axis and scale, all optional. */
export interface CurveReading {
  x?: string;
  y?: string;
  /** Unit the family parameter is read in (TM4-e). */
  parameter?: string;
  scale?: CurveScale;
}

function curveQuery(reading: CurveReading): string {
  const params = new URLSearchParams();
  if (reading.x) params.set("unidade_x", reading.x);
  if (reading.y) params.set("unidade_y", reading.y);
  if (reading.parameter) params.set("unidade_parametro", reading.parameter);
  if (reading.scale) params.set("escala", reading.scale);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * One curve, ready to draw (ADR 0004): points, band and domain already in the
 * reading units. A unit or scale the axis refuses comes back as a 400 whose
 * `detail` names what is admitted.
 */
export function getMaterialCurve(
  materialId: number,
  curveId: number,
  reading: CurveReading = {},
): Promise<Curve> {
  return request<Curve>(
    `/api/materials/${materialId}/curvas/${curveId}${curveQuery(reading)}`,
  );
}

/** What the reader asks of a curve at one x (TM4-b): the number and its unit. */
export interface CurveValueRequest {
  at: number;
  /** Unit of `at` — without it the backend refuses to read. */
  atUnit: string;
  /** Reading unit of y and of the family parameter: the figure's own. */
  y?: string;
  parameter?: string;
}

/**
 * The curve read at a declared x (D-110): the point the source wrote exactly
 * there, converted by the backend, or the absence written. The screen only
 * sends the question — it never interpolates. A path (hysteresis) curve answers
 * 422 with the reason, and a unit the axis refuses is a 400.
 */
export function getCurveValue(
  materialId: number,
  curveId: number,
  ask: CurveValueRequest,
): Promise<CurveValue> {
  return request<CurveValue>(
    `/api/materials/${materialId}/curvas/${curveId}/valor?${curveValueQuery(ask)}`,
  );
}

function curveValueQuery(ask: CurveValueRequest): string {
  const params = new URLSearchParams({
    em: String(ask.at),
    unidade_em: ask.atUnit,
  });
  if (ask.y) params.set("unidade_y", ask.y);
  if (ask.parameter) params.set("unidade_parametro", ask.parameter);
  return params.toString();
}

/** The reading on screen as a file (D-299): the same question, answered by the same rule. */
export function curveValueExportUrl(
  materialId: number,
  curveId: number,
  format: "csv" | "xlsx",
  ask: CurveValueRequest,
): string {
  return `${API_URL}/api/exports/materiais/${materialId}/curvas/${curveId}/valor.${format}?${curveValueQuery(ask)}`;
}

/** The curve's points as a file, in the same reading units as the figure. */
export function curveExportUrl(
  materialId: number,
  curveId: number,
  format: "csv" | "xlsx",
  reading: Pick<CurveReading, "x" | "y"> = {},
): string {
  return `${API_URL}/api/exports/materiais/${materialId}/curvas/${curveId}.${format}${curveQuery({ x: reading.x, y: reading.y })}`;
}

// --- Changes between catalogue releases (D-108) -----------------------------

/** Every release of the official catalogue, grouped by lineage, in write order. */
export function listCatalogReleases(): Promise<CatalogRelease[]> {
  return request<CatalogRelease[]>(`/api/catalogo/releases`);
}

/** What the reader asks of one comparison; every field but the pair is optional. */
export interface ReleaseDiffQuery {
  tipo?: ReleaseRecordStatus;
  classe?: string;
  universo?: ReleaseUniverse;
  pagina?: number;
  porPagina?: number;
}

function releaseDiffQuery(query: ReleaseDiffQuery, withPage: boolean): string {
  const params = new URLSearchParams();
  if (query.tipo) params.set("tipo", query.tipo);
  if (query.classe) params.set("classe", query.classe);
  if (query.universo) params.set("universo", query.universo);
  if (withPage && query.pagina && query.pagina > 1) params.set("pagina", String(query.pagina));
  if (withPage && query.porPagina) params.set("por_pagina", String(query.porPagina));
  const text = params.toString();
  return text ? `?${text}` : "";
}

/**
 * The diff from `base` to `target`, derived by the backend (ADR 0004: the client
 * never compares or converts). Releases are addressed by slug.
 */
export function getReleaseDiff(
  base: string,
  target: string,
  query: ReleaseDiffQuery = {},
): Promise<ReleaseDiff> {
  return request<ReleaseDiff>(
    `/api/catalogo/releases/${encodeURIComponent(base)}/diff/${encodeURIComponent(target)}${releaseDiffQuery(query, true)}`,
  );
}

/** One record of the diff by its external identity — never by name. */
export function getReleaseDiffRecord(
  base: string,
  target: string,
  table: string,
  id: string,
): Promise<ReleaseDiffItem> {
  const params = new URLSearchParams({ tabela: table, id });
  return request<ReleaseDiffItem>(
    `/api/catalogo/releases/${encodeURIComponent(base)}/diff/${encodeURIComponent(target)}/registro?${params.toString()}`,
  );
}

/** The comparison as a file: the filter applies, the page does not. */
export function releaseDiffExportUrl(
  base: string,
  target: string,
  format: "csv" | "xlsx",
  query: Pick<ReleaseDiffQuery, "tipo" | "classe" | "universo"> = {},
): string {
  return `${API_URL}/api/exports/catalogo/releases/${encodeURIComponent(base)}/diff/${encodeURIComponent(target)}.${format}${releaseDiffQuery(query, false)}`;
}

export function getChart(x: string, y: string): Promise<ChartData> {
  return request<ChartData>(
    `/api/materials/chart?x=${encodeURIComponent(x)}&y=${encodeURIComponent(y)}`,
  );
}

export function createMaterial(
  payload: MaterialCreate,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Duplicate one of the caller's own records as an editable copy (D-122). */
export function duplicateMaterial(id: number): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/duplicar`, {
    method: "POST",
  });
}

export function updateMaterial(
  id: number,
  payload: MaterialUpdate,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function replaceMaterialValues(
  id: number,
  values: PropertyValueIn[],
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/values`, {
    method: "PUT",
    body: JSON.stringify(values),
  });
}

export function replaceMaterialComposition(
  id: number,
  entries: CompositionEntryIn[],
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/composicao`, {
    method: "PUT",
    body: JSON.stringify({ entries }),
  });
}

/** TM2-g (D-255): add one composition row, validated with the whole composition. */
export function addMaterialCompositionEntry(
  id: number,
  entry: CompositionEntryIn,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/composicao/linhas`, {
    method: "POST",
    body: JSON.stringify(entry),
  });
}

/** TM2-g (D-255): rewrite one stored composition row; the others stay as stored. */
export function updateMaterialCompositionEntry(
  id: number,
  entryId: number,
  entry: CompositionEntryIn,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/composicao/linhas/${entryId}`, {
    method: "PUT",
    body: JSON.stringify(entry),
  });
}

/** TM2-g (D-255): remove one stored composition row. */
export function deleteMaterialCompositionEntry(
  id: number,
  entryId: number,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/composicao/linhas/${entryId}`, {
    method: "DELETE",
  });
}

export function replaceMaterialDesignations(
  id: number,
  designations: DesignationIn[],
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/designacoes`, {
    method: "PUT",
    body: JSON.stringify({ designations }),
  });
}

/** D-299: add one designation; the others stay as stored. */
export function addMaterialDesignation(id: number, row: DesignationIn): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/designacoes/linhas`, {
    method: "POST",
    body: JSON.stringify(row),
  });
}

/** D-299: rewrite one stored designation in place, keeping its declared equivalences. */
export function updateMaterialDesignation(
  id: number,
  designationId: number,
  row: DesignationIn,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/designacoes/linhas/${designationId}`, {
    method: "PUT",
    body: JSON.stringify(row),
  });
}

/** D-299: remove one designation, and the equivalences declared with it. */
export function deleteMaterialDesignation(
  id: number,
  designationId: number,
): Promise<MaterialDetail> {
  return request<MaterialDetail>(`/api/materials/${id}/designacoes/linhas/${designationId}`, {
    method: "DELETE",
  });
}

export function listCurveKinds(): Promise<CurveKindSpec[]> {
  return request<CurveKindSpec[]>(`/api/materials/curvas-tipos`);
}

export function createMaterialCurve(materialId: number, payload: CurveIn): Promise<CurveSummary> {
  return request<CurveSummary>(`/api/materials/${materialId}/curvas`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function replaceMaterialCurve(
  materialId: number,
  curveId: number,
  payload: CurveIn,
): Promise<CurveSummary> {
  return request<CurveSummary>(`/api/materials/${materialId}/curvas/${curveId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteMaterialCurve(materialId: number, curveId: number): Promise<void> {
  return request<void>(`/api/materials/${materialId}/curvas/${curveId}`, { method: "DELETE" });
}

export function deactivateMaterial(id: number): Promise<void> {
  return request<void>(`/api/materials/${id}`, { method: "DELETE" });
}

/** D-233: withdraw several of the caller's own records at once; all or none. */
export function deleteOwnMaterials(ids: number[]): Promise<{ deleted: number[] }> {
  return request<{ deleted: number[] }>(`/api/materials/batch-delete`, {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

// --- Classes --------------------------------------------------------------

export function listClasses(): Promise<MaterialClass[]> {
  return request<MaterialClass[]>(`/api/classes`, REVALIDATE);
}

export function createClass(payload: MaterialClassIn): Promise<MaterialClass> {
  return request<MaterialClass>(`/api/classes`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateClass(
  id: number,
  payload: MaterialClassIn,
): Promise<MaterialClass> {
  return request<MaterialClass>(`/api/classes/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** D-233: change only a class's parent (`null` = to the root); nothing else moves. */
export function moveClass(id: number, parentId: number | null): Promise<MaterialClass> {
  return request<MaterialClass>(`/api/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ parent_id: parentId }),
  });
}

/**
 * D-238: edit a class from the Admin's table — any of parent, name and
 * description, only the ones sent. The slug (the class's address) and the
 * family prose never change here.
 */
export function patchClass(
  id: number,
  patch: { parent_id?: number | null; name?: string; description?: string | null },
): Promise<MaterialClass> {
  return request<MaterialClass>(`/api/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteClass(id: number): Promise<void> {
  return request<void>(`/api/classes/${id}`, { method: "DELETE" });
}

// --- Processes (P0-2) -----------------------------------------------------

export function listProcesses(): Promise<Process[]> {
  return request<Process[]>(`/api/processes`, REVALIDATE);
}

export interface ProcessMatrixQuery {
  massa?: string;
  massaUnidade?: string;
  espessura?: string;
  espessuraUnidade?: string;
  lote?: string;
}

/**
 * Material family × process, narrowed by capability (D-219). Values are sent
 * as typed with their unit; the backend converts (`units.py`) and compares.
 */
export function getProcessMatrix(query: ProcessMatrixQuery = {}): Promise<ProcessMatrix> {
  const params = new URLSearchParams();
  // A half-typed or malformed number is not sent: it filters nothing yet.
  const number = (text: string | undefined) => {
    const value = (text ?? "").trim().replace(",", ".");
    return /^\d+(\.\d+)?$/.test(value) ? value : "";
  };
  if (number(query.massa)) {
    params.set("massa", number(query.massa));
    if (query.massaUnidade) params.set("massa_unidade", query.massaUnidade);
  }
  if (number(query.espessura)) {
    params.set("espessura", number(query.espessura));
    if (query.espessuraUnidade) params.set("espessura_unidade", query.espessuraUnidade);
  }
  if (number(query.lote)) params.set("lote", number(query.lote));
  const text = params.toString();
  return request<ProcessMatrix>(`/api/processes/matrix${text ? `?${text}` : ""}`);
}

export function listProcessClasses(): Promise<ProcessClass[]> {
  return request<ProcessClass[]>(`/api/processes/classes`, REVALIDATE);
}

/**
 * The process attribute catalogue (P0-4) — what a limit stage over processes can
 * select on, and which shape of value each attribute holds.
 *
 * A call of its own and not part of `listProperties`: the two catalogues are
 * separate tables precisely so a material property picker cannot reach "faixa de
 * massa" and offer a process capability as a material property.
 */
export function listProcessAttributes(): Promise<ProcessAttribute[]> {
  return request<ProcessAttribute[]>(`/api/processes/attributes`, REVALIDATE);
}

/** One process with its attributes and their provenance — the datasheet (P1-4). */
export function getProcess(slug: string): Promise<ProcessDetail> {
  return request<ProcessDetail>(`/api/processes/${encodeURIComponent(slug)}`);
}

/** Create a process of the reader's own (D-320). */
export function createProcess(payload: ProcessIn): Promise<ProcessDetail> {
  return request<ProcessDetail>(`/api/processes`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Replace one of the reader's own processes (D-320). */
export function updateProcess(slug: string, payload: ProcessIn): Promise<ProcessDetail> {
  return request<ProcessDetail>(`/api/processes/${encodeURIComponent(slug)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Copy any process the reader can open into an editable one of their own (D-320). */
export function duplicateProcess(slug: string): Promise<ProcessDetail> {
  return request<ProcessDetail>(`/api/processes/${encodeURIComponent(slug)}/duplicar`, {
    method: "POST",
  });
}

/** Withdraw one of the reader's own processes (D-320). */
export function deleteProcess(slug: string): Promise<void> {
  return request<void>(`/api/processes/${encodeURIComponent(slug)}`, { method: "DELETE" });
}

/** One process family as a record: prose, breadcrumb, subfolders, processes (P1-4). */
export function getProcessClass(slug: string): Promise<ProcessClassDetail> {
  return request<ProcessClassDetail>(
    `/api/processes/classes/${encodeURIComponent(slug)}`,
  );
}

/** One material family as a record: prose, breadcrumb, subfolders (P1-4). */
export function getClass(slug: string): Promise<MaterialClassDetail> {
  return request<MaterialClassDetail>(
    `/api/classes/${encodeURIComponent(slug)}`,
  );
}

// --- Properties -----------------------------------------------------------

// --- Glossário (D-130b) --------------------------------------------------------

/** Os verbetes conceituais do glossário de propriedades. */
export function listGlossary(): Promise<GlossaryEntry[]> {
  return request<GlossaryEntry[]>(`/api/glossario`, REVALIDATE);
}

// --- Notas de família (D-151) ---------------------------------------------------

/** As notas conceituais de família de materiais, por slug da classe. */
export function listFamilyNotes(): Promise<FamilyNoteEntry[]> {
  return request<FamilyNoteEntry[]>(`/api/familias/notas`);
}

/** D-127: the level each property and tool declares. Only the menu reads it (D-312). */
export function getDepthProfiles(): Promise<{ tool_min_level: Record<string, number> }> {
  return request(`/api/properties/niveis`, REVALIDATE);
}

export function listProperties(): Promise<PropertyDefinition[]> {
  return request<PropertyDefinition[]>(`/api/properties`, REVALIDATE);
}

/** The material's level on every ordinal property, absence written (D-126). */
export function getMaterialOrdinals(materialId: number): Promise<MaterialOrdinalValues> {
  return request<MaterialOrdinalValues>(`/api/materials/${materialId}/ordinais`);
}

/** Ordinal material properties and their scales, worst level first (D-126). */
export function listOrdinalProperties(): Promise<OrdinalProperty[]> {
  return request<OrdinalProperty[]>(`/api/properties/ordinais`, REVALIDATE);
}

/** The scale of an ordinal property with what depends on each level (curator, D-251). */
export function getOrdinalScale(slug: string): Promise<OrdinalScale> {
  return request<OrdinalScale>(`/api/properties/ordinais/${encodeURIComponent(slug)}/escala`);
}

/** Reshape an ordinal scale by hand; the server refuses what is in use and audits the rest (D-251). */
export function updateOrdinalScale(slug: string, body: OrdinalScaleUpdate): Promise<OrdinalScale> {
  return request<OrdinalScale>(`/api/properties/ordinais/${encodeURIComponent(slug)}/escala`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function createProperty(
  payload: PropertyDefinitionIn,
): Promise<PropertyDefinition> {
  return request<PropertyDefinition>(`/api/properties`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProperty(
  id: number,
  payload: PropertyDefinitionIn,
): Promise<PropertyDefinition> {
  return request<PropertyDefinition>(`/api/properties/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** D-233: name, description and reading unit only — slug and dimension are not reachable. */
export function patchProperty(
  id: number,
  patch: { name?: string; description?: string | null; display_unit?: string | null },
): Promise<PropertyDefinition> {
  return request<PropertyDefinition>(`/api/properties/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

/** D-236: the bibliographic fields a curator corrects on a source; a field left out is kept, `null` clears. */
export type SourcePatch = Partial<
  Pick<SourceReference, "authors" | "title" | "publisher" | "year" | "url" | "accessed_on">
> &
  /** D-244: the registration fields (`label` is never `null`; the others clear with `null`). */
  Partial<Pick<SourceRecord, "label" | "reference" | "license_label" | "license_url">>;

/** D-249: a source registered by hand; label and licence are required, the rest may stay blank. */
export interface SourceCreate {
  label: string;
  license_label: string;
  license_url?: string | null;
  reference?: string | null;
  contains_third_party_data?: boolean;
  authors?: string | null;
  title?: string | null;
  publisher?: string | null;
  year?: number | null;
  url?: string | null;
  accessed_on?: string | null;
}

/** D-249: the source that kept the citations after a merge, and how many rows moved to it. */
export interface SourceMergeResult {
  target: SourceRecord;
  moved: number;
}

export function createSource(body: SourceCreate): Promise<SourceRecord> {
  return request<SourceRecord>("/api/sources", { method: "POST", body: JSON.stringify(body) });
}

/** D-249: only a source nothing cites; a cited one is a 409 that says what cites it. */
export function deleteSource(id: number): Promise<void> {
  return request<void>(`/api/sources/${id}`, { method: "DELETE" });
}

/** D-249: every citation of `id` moves to `targetId` and `id` is removed, audited. */
export function mergeSource(id: number, targetId: number): Promise<SourceMergeResult> {
  return request<SourceMergeResult>(`/api/sources/${id}/mesclar`, {
    method: "POST",
    body: JSON.stringify({ target_id: targetId }),
  });
}

/** D-244: every registered source, for the Admin's list (`GET /api/sources`). */
export function listSources(): Promise<SourceRecord[]> {
  return request<SourceRecord[]>("/api/sources");
}

export function patchSource(id: number, patch: SourcePatch): Promise<SourceRecord> {
  return request<SourceRecord>(`/api/sources/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteProperty(id: number): Promise<void> {
  return request<void>(`/api/properties/${id}`, { method: "DELETE" });
}

// --- Imports ----------------------------------------------------------------

export async function uploadImportFile(file: File): Promise<UploadResult> {
  // FormData: the browser sets the multipart Content-Type (with boundary)
  // itself, so this request must NOT go through the JSON `request` helper.
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/api/imports/upload`, {
    method: "POST",
    body: form,
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Falha no envio do arquivo"),
      res.status,
    );
  }
  return (await res.json()) as UploadResult;
}

export function previewImportSheet(
  jobId: number,
  sheetName: string,
): Promise<UploadResult> {
  return request<UploadResult>(`/api/imports/${jobId}/preview`, {
    method: "POST",
    body: JSON.stringify({ sheet_name: sheetName }),
  });
}

export function validateImport(
  jobId: number,
  mapping: ImportMapping,
): Promise<ValidationReport> {
  return request<ValidationReport>(`/api/imports/${jobId}/validate`, {
    method: "POST",
    body: JSON.stringify({ mapping }),
  });
}

export function commitImport(jobId: number): Promise<CommitResult> {
  return request<CommitResult>(`/api/imports/${jobId}/commit`, {
    method: "POST",
  });
}

export function cancelImport(jobId: number): Promise<ImportJobOut> {
  return request<ImportJobOut>(`/api/imports/${jobId}/cancel`, {
    method: "POST",
  });
}

export function rollbackImport(jobId: number): Promise<ImportJobOut> {
  return request<ImportJobOut>(`/api/imports/${jobId}/rollback`, {
    method: "POST",
  });
}

export function listImports(): Promise<ImportJobOut[]> {
  return request<ImportJobOut[]>(`/api/imports`);
}

export function listImportTemplates(): Promise<ImportTemplate[]> {
  return request<ImportTemplate[]>(`/api/import-templates`);
}

export function createImportTemplate(
  name: string,
  mapping: ImportMapping,
): Promise<ImportTemplate> {
  return request<ImportTemplate>(`/api/import-templates`, {
    method: "POST",
    body: JSON.stringify({ name, mapping }),
  });
}

// --- Selection --------------------------------------------------------------

export function runSelection(payload: RunRequest): Promise<RunResult> {
  return request<RunResult>(`/api/selection/run`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** The funnel's counts only, for the live preview while limits are edited (D-210). */
export function previewFunnel(payload: FunnelPreviewRequest): Promise<FunnelPreview> {
  return request<FunnelPreview>(`/api/selection/funnel`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Classic formulations the wizard applies in one click (D-210). */
export function listStudyTemplates(): Promise<StudyTemplate[]> {
  return request<StudyTemplate[]>(`/api/selection/templates`);
}

/** What changed between two runs of the same study, computed in the backend (D-210). */
/** D-245: the runs kept in a saved study's history, newest first. */
export function listStudyRuns(studyId: number): Promise<SavedRun[]> {
  return request<SavedRun[]>(`/api/selection/studies/${studyId}/runs`);
}

/** D-245: run the saved study now and keep the answer in its history. */
export function keepStudyRun(studyId: number, label: string): Promise<SavedRunCreated> {
  return request<SavedRunCreated>(`/api/selection/studies/${studyId}/runs`, {
    method: "POST",
    body: JSON.stringify({ label: label.trim() || null }),
  });
}

export function deleteStudyRun(studyId: number, runId: number): Promise<void> {
  return request<void>(`/api/selection/studies/${studyId}/runs/${runId}`, { method: "DELETE" });
}

/** D-245: two kept runs, record by record, from what each stored. Nothing re-runs. */
export function compareStudyRuns(studyId: number, before: number, after: number): Promise<RunDiff> {
  const query = new URLSearchParams({ antes: String(before), depois: String(after) });
  return request<RunDiff>(`/api/selection/studies/${studyId}/runs/compare?${query}`);
}

export function diffRuns(payload: RunDiffRequest): Promise<RunDiff> {
  return request<RunDiff>(`/api/selection/run-diff`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** The weight budget of the criteria as typed, plus the top-N they rank (D-87). */
export function previewWeights(payload: WeightsPreviewRequest): Promise<WeightsPreview> {
  return request<WeightsPreview>(`/api/selection/weights-preview`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deriveAhpWeights(
  payload: AhpWeightsIn,
): Promise<AhpWeightsOut> {
  return request<AhpWeightsOut>(`/api/selection/ahp-weights`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function evaluateIndex(
  expression: string,
  goal: "maximize" | "minimize",
): Promise<IndexResult> {
  return request<IndexResult>(`/api/selection/index`, {
    method: "POST",
    body: JSON.stringify({ expression, goal }),
  });
}

/** A paleta da calculadora de expressões (D-191): propriedades, funções e constantes. */
export function getExpressionPalette(
  universe: ExpressionUniverse = "material",
): Promise<ExpressionPalette> {
  return request<ExpressionPalette>(
    `/api/expressions/palette?universe=${encodeURIComponent(universe)}`,
  );
}

/**
 * LaTeX amigável, dimensão, unidade e erros com posição de uma expressão
 * (D-191). Nunca avalia: responde 200 mesmo quando a expressão é recusada.
 */
export function describeExpression(
  expression: string,
  universe: ExpressionUniverse = "material",
): Promise<ExpressionDescription> {
  return request<ExpressionDescription>(`/api/expressions/describe`, {
    method: "POST",
    body: JSON.stringify({ expression, universe }),
  });
}

export function listPerformanceIndices(): Promise<PerformanceIndex[]> {
  return request<PerformanceIndex[]>(`/api/performance-indices`);
}

export function listStudies(): Promise<StudySummary[]> {
  return request<StudySummary[]>(`/api/selection/studies`);
}

/** One row of the palette's light search (D-207): only what it shows and links to. */
export interface QuickSearchHit {
  kind: "material" | "process" | "notebook" | "study";
  id: number;
  name: string;
  class_name: string | null;
  /** Set only for a process, whose page is addressed by slug. */
  slug: string | null;
}

/**
 * `GET /api/search` (D-207): ranked by the server (name starts with the term >
 * whole word > word prefix > contains), accents ignored, `limit` per kind.
 * Replaces downloading the whole catalogue the first time the palette opened.
 */
export function quickSearch(
  q: string,
  limit = 6,
  signal?: AbortSignal,
): Promise<{ items: QuickSearchHit[] }> {
  const query = new URLSearchParams({ q, limit: String(limit) });
  return request<{ items: QuickSearchHit[] }>(`/api/search?${query.toString()}`, { signal });
}

export function getStudy(id: number): Promise<StudyDetail> {
  return request<StudyDetail>(`/api/selection/studies/${id}`);
}

export function createStudy(payload: StudyIn): Promise<StudyDetail> {
  return request<StudyDetail>(`/api/selection/studies`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Create a study from the text of an exported study file (D-122). The text is
 * sent as the request body, untouched: the file is untrusted input and it is the
 * server that bounds, parses and validates it — nothing in it is evaluated here.
 */
export function importStudyFile(text: string): Promise<StudyDetail> {
  return request<StudyDetail>(`/api/selection/studies/import`, {
    method: "POST",
    body: text,
  });
}

/** The versioned JSON file of one saved study (D-122), an attachment. */
export function studyFileUrl(studyId: number): string {
  return `${API_URL}/api/selection/studies/${studyId}/export`;
}

/** FL-c (D-240): change only a saved study's own note. Blank clears it. */
export function patchStudyNotes(id: number, notes: string): Promise<StudyDetail> {
  return request<StudyDetail>(`/api/selection/studies/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ notes }),
  });
}

export function deleteStudy(id: number): Promise<void> {
  return request<void>(`/api/selection/studies/${id}`, { method: "DELETE" });
}

/** D-250: the last kept run of a material study (`null` when none was kept). */
export function getLatestSelectionRun(n = 5): Promise<LatestRun | null> {
  return request<LatestRun | null>(`/api/selection/runs/latest?n=${n}`);
}

export function runStudy(id: number): Promise<RunResult> {
  return request<RunResult>(`/api/selection/studies/${id}/run`, {
    method: "POST",
  });
}

// --- Saved charts -----------------------------------------------------------

export function listSavedCharts(): Promise<SavedChartListItem[]> {
  return request<SavedChartListItem[]>(`/api/saved-charts`);
}

export function getSavedChart(id: number): Promise<SavedChart> {
  return request<SavedChart>(`/api/saved-charts/${id}`);
}

export function createSavedChart(payload: SavedChartIn): Promise<SavedChart> {
  return request<SavedChart>(`/api/saved-charts`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteSavedChart(id: number): Promise<void> {
  return request<void>(`/api/saved-charts/${id}`, { method: "DELETE" });
}

// --- Saved views (D-209) ---------------------------------------------------

export function listSavedViews(scope: SavedViewScope): Promise<SavedView[]> {
  return request<SavedView[]>(`/api/saved-views?scope=${encodeURIComponent(scope)}`);
}

export function createSavedView(payload: SavedViewIn): Promise<SavedView> {
  return request<SavedView>(`/api/saved-views`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateSavedView(id: number, patch: SavedViewPatch): Promise<SavedView> {
  return request<SavedView>(`/api/saved-views/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteSavedView(id: number): Promise<void> {
  return request<void>(`/api/saved-views/${id}`, { method: "DELETE" });
}

// --- Visualisation ----------------------------------------------------------

export function getPropertyMap(
  payload: PropertyMapRequest,
): Promise<PropertyMap> {
  return request<PropertyMap>(`/api/charts/property-map`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Move a Chart Stage region between the map's reading units and canonical
 * units (D-81). The map draws in g/cm³ and GPa (D-70); the stage stores and
 * compares in kg/m³ and Pa (D-60). The conversion is the backend's — the same
 * rule the map is drawn with — and never a factor applied here.
 */
export function convertMapBox(
  payload: MapBoxRequest,
  unitChoices?: Record<string, string>,
): Promise<MapBoxOut> {
  return request<MapBoxOut>(withUnits(`/api/charts/map-box`, unitChoices), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Move an iso-index line over a material map (D-211): to a level, or through
 * the point the reader dragged it to. The level, the segment and the two sides
 * are the backend's — the page never reads a level off the pointer itself.
 */
export function moveIndexLine(payload: IndexLineRequest): Promise<IndexLineOut> {
  return request<IndexLineOut>(`/api/charts/index-line`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** The classic Ashby charts, as data: axes, scale and index (D-211). */
export function listMapPresets(): Promise<MapPreset[]> {
  return request<MapPreset[]>(`/api/charts/presets`);
}

export function getComparison(payload: ComparisonRequest): Promise<Comparison> {
  return request<Comparison>(`/api/charts/compare`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// --- Dashboard ---------------------------------------------------------------

/**
 * The panel's global filters as a query string (D-193). Defaults are left out,
 * so the unfiltered panel asks exactly what it always asked.
 */
export function dashboardQuery(
  filters: DashboardFilters = {},
  extra: Record<string, string | number | null | undefined> = {},
): string {
  const params = new URLSearchParams();
  if (filters.classe) params.set("classe", filters.classe);
  // D-250: one `subclasse` per subclass; the API reads the repeated key as a list.
  for (const name of filters.subclasses ?? []) params.append("subclasse", name);
  if (filters.nivel && filters.nivel !== 3) params.set("nivel", String(filters.nivel));
  if (filters.demo && filters.demo !== "todos") params.set("demo", filters.demo);
  for (const [key, value] of Object.entries(extra)) {
    if (value !== null && value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function getDashboardOverview(filters: DashboardFilters = {}): Promise<DashboardOverview> {
  return request<DashboardOverview>(`/api/dashboard/overview${dashboardQuery(filters)}`);
}

export function getDashboardDistribution(
  propertySlug: string,
  filters: DashboardFilters = {},
): Promise<PropertyDistribution> {
  return request<PropertyDistribution>(
    `/api/dashboard/distribution/${encodeURIComponent(propertySlug)}${dashboardQuery(filters)}`,
  );
}

export function getDashboardComposition(filters: DashboardFilters = {}): Promise<DashboardComposition> {
  return request<DashboardComposition>(`/api/dashboard/composition${dashboardQuery(filters)}`);
}

export function getDashboardProcesses(filters: DashboardFilters = {}): Promise<DashboardProcesses> {
  return request<DashboardProcesses>(`/api/dashboard/processes${dashboardQuery(filters)}`);
}

export function getDashboardSources(filters: DashboardFilters = {}): Promise<DashboardSources> {
  return request<DashboardSources>(`/api/dashboard/sources${dashboardQuery(filters)}`);
}

export function getDashboardPropertyStats(
  propertySlug: string,
  filters: DashboardFilters = {},
): Promise<DashboardPropertyStats> {
  return request<DashboardPropertyStats>(
    `/api/dashboard/property/${encodeURIComponent(propertySlug)}${dashboardQuery(filters)}`,
  );
}

export function getDashboardTop(
  target: { propriedade: string } | { indice: string },
  options: { n?: number; ordem?: "melhor" | "pior" } = {},
  filters: DashboardFilters = {},
): Promise<DashboardTop> {
  return request<DashboardTop>(
    `/api/dashboard/top${dashboardQuery(filters, { ...target, n: options.n, ordem: options.ordem })}`,
  );
}

export function getDashboardCorrelation(
  propertySlugs: string[] | null,
  filters: DashboardFilters = {},
): Promise<DashboardCorrelation> {
  return request<DashboardCorrelation>(
    `/api/dashboard/correlation${dashboardQuery(filters, {
      propriedades: propertySlugs && propertySlugs.length > 0 ? propertySlugs.join(",") : null,
    })}`,
  );
}

/** D-250: one Spearman matrix per material class, the same properties in each. */
export function getDashboardCorrelationByClass(
  propertySlugs: string[] | null,
  filters: DashboardFilters = {},
): Promise<DashboardCorrelationByClass> {
  return request<DashboardCorrelationByClass>(
    `/api/dashboard/correlation/by-class${dashboardQuery(filters, {
      propriedades: propertySlugs && propertySlugs.length > 0 ? propertySlugs.join(",") : null,
    })}`,
  );
}

/** D-250: what each catalogue release brought; only the demo filter applies. */
export function getDashboardReleases(filters: DashboardFilters = {}): Promise<DashboardReleaseHistory> {
  return request<DashboardReleaseHistory>(
    `/api/dashboard/releases${dashboardQuery({ demo: filters.demo })}`,
  );
}

export function getDashboardActivity(): Promise<DashboardActivity> {
  return request<DashboardActivity>(`/api/dashboard/activity`);
}

/** D-239: the import template — the recognised headers and one example row the importer refuses. */
export function importTemplateUrl(): string {
  return `${API_URL}/api/imports/modelo.csv`;
}

/** The CSV of one tab of the panel — a plain download link, escaped server-side. */
export function dashboardExportUrl(section: DashboardSection, filters: DashboardFilters = {}): string {
  return `${API_URL}/api/dashboard/export.csv${dashboardQuery(filters, { secao: section })}`;
}

// --- Optional AI layer ------------------------------------------------------

export function getAIStatus(): Promise<AIStatus> {
  return request<AIStatus>(`/api/ai/status`);
}

/**
 * D-228: try the model (a small JSON), the embedding and the web search once
 * each. Spends no daily quota; limited per person per hour (429 past it).
 */
export function runAIDiagnostico(): Promise<AIDiagnostico> {
  return request<AIDiagnostico>(`/api/ai/diagnostico`, { method: "POST" });
}

/**
 * D-228: up to three checked next steps for one tool's screen. The context
 * carries what the screen shows (ids, slugs, parameters); the server
 * validates and enriches it. Nothing is applied: each action is a proposal.
 */
export function suggestNextSteps(
  tool: SuggestTool,
  context: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<SuggestionsOut> {
  const payload: SuggestRequest = { tool, context };
  return request<SuggestionsOut>(`/api/ai/suggest`, {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

/**
 * The project assistant (D-224): a plain request becomes parts, limits with
 * their origin, and the first materials of the catalogue. `signal` cancels the
 * call — the wizard interprets while the person types and drops the stale one.
 */
export function planProject(payload: PlanRequest, signal?: AbortSignal): Promise<ProjectPlan> {
  return request<ProjectPlan>(`/api/ai/plan`, {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

/**
 * D-266: one turn of the conversation bubble. The gesture picks the route on the
 * server — text is a new plan (rules first), an adjustment reruns the plan, a tool
 * without text asks for the screen's suggestions. A busy server answers 503 with
 * `Retry-After`, carried on the `ApiError`.
 */
export function agentTurn(payload: AgentTurnRequest, signal?: AbortSignal): Promise<AgentTurnResponse> {
  return request<AgentTurnResponse>(`/api/ai/agent/turn`, {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

/** The same plan run again with the person's choices — no model, no quota. */
export function runPlan(payload: PlanRunRequest): Promise<PlanRunResponse> {
  return request<PlanRunResponse>(`/api/ai/plan/run`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function explainStudy(studyId: number): Promise<Explanation> {
  return request<Explanation>(`/api/ai/explain`, {
    method: "POST",
    body: JSON.stringify({ study_id: studyId }),
  });
}

// --- Billing (assinatura Stripe) ---------------------------------------------

export function getBillingStatus(): Promise<BillingStatus> {
  return request<BillingStatus>(`/api/billing/status`);
}

export function createCheckoutSession(): Promise<CheckoutSession> {
  return request<CheckoutSession>(`/api/billing/checkout`, { method: "POST" });
}

export function createPortalSession(): Promise<PortalSession> {
  return request<PortalSession>(`/api/billing/portal`, { method: "POST" });
}

// --- Exports ----------------------------------------------------------------
// Downloads are plain links rather than fetch calls: the browser then handles
// the Content-Disposition filename and the save dialog natively.
//
// "html" is not a download: the API serves it inline so the browser renders it
// and the user prints it to PDF. That is deliberately how the project gets a
// PDF without taking on a PDF-generation dependency.

export type ExportFormat = "csv" | "xlsx" | "html" | "docx" | "pptx";

/** True when the format opens in the browser instead of downloading. */
export function opensInBrowser(format: ExportFormat): boolean {
  return format === "html";
}

export function catalogueExportUrl(format: ExportFormat): string {
  return `${API_URL}/api/exports/catalogo.${format}`;
}

/**
 * The line the server writes at the end of a catalogue CSV that broke half way (D-244). The
 * status was already sent, so the file itself says it is incomplete; D-249 reads it back so the
 * screen can say so too, instead of leaving the reader to open the file and notice.
 */
export const CSV_STREAM_ERROR_PREFIX = "# ERRO:";

/** Whether the end of a CSV carries the server's "interrupted" line (a line of its own, last). */
export function csvEndsInStreamError(tail: string): boolean {
  const lines = tail.split(/\r?\n/).filter((line) => line.trim() !== "");
  return lines.length > 0 && lines[lines.length - 1]!.replace(/^\uFEFF/, "").startsWith(CSV_STREAM_ERROR_PREFIX);
}

/** How much of the end of the file is read to look for that line: it is one short line. */
const CSV_TAIL_BYTES = 1024;

/**
 * The catalogue as a file, fetched (D-249) so the page can see how it ended: a CSV that came back
 * cut says so in its last line, and `truncated` is true then. Only the CSV can end that way (it
 * is streamed; the spreadsheet is built whole before it is sent). The caller saves the blob under
 * the server's own filename, truncated or not, and tells the reader.
 */
export async function downloadCatalogueFile(
  format: ExportFormat,
): Promise<{ blob: Blob; filename: string; truncated: boolean }> {
  const res = await fetch(catalogueExportUrl(format), {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(await errorMessage(res, "Falha ao gerar o arquivo do catálogo."), res.status);
  }
  const blob = await res.blob();
  const match = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "");
  const truncated =
    format === "csv" && csvEndsInStreamError(await blob.slice(-CSV_TAIL_BYTES).text());
  return { blob, filename: match?.[1] ?? `catalogo.${format}`, truncated };
}

export function studyExportUrl(studyId: number, format: ExportFormat): string {
  return `${API_URL}/api/exports/estudos/${studyId}.${format}`;
}

/**
 * D-263: the report of a project with parts — the parts, the sums and the trial as one
 * document, answered by the server from the catalogue as it stands. HTML opens to be printed;
 * the others download.
 */
export type ProjectReportFormat = "html" | "xlsx" | "csv" | "docx";
export function projectReportUrl(assemblyId: number, format: ProjectReportFormat = "html"): string {
  return `${API_URL}/api/exports/projetos/${assemblyId}/laudo.${format}`;
}

/**
 * The engineering report (laudo): a document distinct from the selection
 * report, combining a ranking figure, the same audit tables, and — when the
 * AI layer is on — an interpretive narrative. HTML opens inline; DOCX and
 * PPTX download as native files.
 */
export function studyLaudoUrl(
  studyId: number,
  responsible?: string,
  format: "html" | "docx" | "pptx" = "html",
): string {
  const trimmed = responsible?.trim();
  const query = trimmed
    ? `?${new URLSearchParams({ responsavel: trimmed })}`
    : "";
  return `${API_URL}/api/exports/estudos/${studyId}/laudo.${format}${query}`;
}

// --- Laudo de engenharia emitido (D-241) --------------------------------------

/** What the engineer declares about one laudo; the same fields preview and issue. */
export interface LaudoInputs {
  engineer_name?: string | null;
  engineer_title?: string | null;
  engineer_registration?: string | null;
  art_number?: string | null;
  city?: string | null;
  /** `AAAA-MM-DD`. */
  issue_date?: string | null;
  client_name?: string | null;
  client_project?: string | null;
  part_mass_kg?: number | null;
  batch_size?: number | null;
}

/** One frozen version of a study's laudo. */
export interface IssuedLaudo {
  id: number;
  study_id: number | null;
  /** D-304: the project with parts, when the laudo is about one. */
  assembly_id?: number | null;
  subject_kind?: "estudo" | "projeto";
  study_name: string;
  version: number;
  engineer_name: string;
  engineer_title: string | null;
  engineer_registration: string | null;
  art_number: string | null;
  city: string | null;
  issue_date: string | null;
  client_name: string | null;
  client_project: string | null;
  content_sha256: string;
  short_code: string;
  verify_url: string;
  issued_at: string;
  /** The current signed PDF of this version (D-243) and how many uploads it has had. */
  signed_pdf?: SignedPdf | null;
  signed_pdf_count?: number;
}

/** One upload of the PDF the engineer signed (D-243). */
export interface SignedPdf {
  id: number;
  issued_report_id: number;
  filename: string;
  size_bytes: number;
  sha256: string;
  short_sha256: string;
  uploaded_at: string;
  uploaded_by: string | null;
  /** The newest upload of the version; the others are history. */
  current: boolean;
}

const LAUDO_QUERY: Array<[keyof LaudoInputs, string]> = [
  ["engineer_name", "responsavel"],
  ["engineer_title", "titulo"],
  ["engineer_registration", "registro"],
  ["art_number", "art"],
  ["city", "cidade"],
  ["issue_date", "data"],
  ["client_name", "cliente"],
  ["client_project", "projeto"],
  ["part_mass_kg", "massa"],
  ["batch_size", "lote"],
];

/** The visual laudo's preview (watermarked), built from the form's fields. */
export function laudoPreviewUrl(studyId: number, inputs: LaudoInputs): string {
  return `${API_URL}/api/exports/estudos/${studyId}/laudo.html${laudoQuery(inputs)}`;
}

function laudoQuery(inputs: LaudoInputs): string {
  const params = new URLSearchParams();
  for (const [key, name] of LAUDO_QUERY) {
    const value = inputs[key];
    if (value === null || value === undefined) continue;
    const text = String(value).trim();
    if (text) params.set(name, text);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * The editable twin of the laudo (D-243), as a download: Word or PowerPoint with the
 * fields typed in the form. Same query as the preview; never the issued, signed laudo.
 */
export function laudoFileUrl(
  studyId: number,
  inputs: LaudoInputs,
  format: "docx" | "pptx",
): string {
  return laudoPreviewUrl(studyId, inputs).replace("/laudo.html", `/laudo.${format}`);
}

export function issueLaudo(studyId: number, inputs: LaudoInputs): Promise<IssuedLaudo> {
  return request<IssuedLaudo>(`/api/exports/estudos/${studyId}/laudo/emitir`, {
    method: "POST",
    body: JSON.stringify(inputs),
  });
}

export function listLaudoVersions(studyId: number): Promise<IssuedLaudo[]> {
  return request<IssuedLaudo[]>(`/api/exports/estudos/${studyId}/laudo/versoes`);
}

/** One issued version, frozen: opens inline to be printed and signed. */
export function laudoVersionUrl(studyId: number, version: number): string {
  return `${API_URL}/api/exports/estudos/${studyId}/laudo/versoes/${version}.html`;
}

/**
 * Word or PowerPoint of an issued version, made from what was frozen at the issue (D-252), not
 * from today's study: the cover says "cópia editável da versão emitida N, código X".
 */
export function laudoVersionFileUrl(
  studyId: number,
  version: number,
  format: "docx" | "pptx",
): string {
  return `${API_URL}/api/exports/estudos/${studyId}/laudo/versoes/${version}.${format}`;
}

/** D-304: the same four steps for the laudo of a project with parts. */
export function projectLaudoPreviewUrl(assemblyId: number, inputs: LaudoInputs): string {
  return `${API_URL}/api/exports/projetos/${assemblyId}/laudo/previa.html${laudoQuery(inputs)}`;
}

export function issueProjectLaudo(assemblyId: number, inputs: LaudoInputs): Promise<IssuedLaudo> {
  return request<IssuedLaudo>(`/api/exports/projetos/${assemblyId}/laudo/emitir`, {
    method: "POST",
    body: JSON.stringify(inputs),
  });
}

export function listProjectLaudoVersions(assemblyId: number): Promise<IssuedLaudo[]> {
  return request<IssuedLaudo[]>(`/api/exports/projetos/${assemblyId}/laudo/versoes`);
}

export function projectLaudoVersionUrl(assemblyId: number, version: number): string {
  return `${API_URL}/api/exports/projetos/${assemblyId}/laudo/versoes/${version}.html`;
}

/** Word or PowerPoint of an issued version of a project, from what was frozen (D-305). */
export function projectLaudoVersionFileUrl(
  assemblyId: number,
  version: number,
  format: "docx" | "pptx",
): string {
  return `${API_URL}/api/exports/projetos/${assemblyId}/laudo/versoes/${version}.${format}`;
}

// --- Aparência na conta (D-249) --------------------------------------------------

/** The four choices kept on the account (`GET/PUT /api/me/appearance`). */
export interface AccountAppearance {
  color: string;
  contrast: string;
  motion: string;
  rail: string;
  /** D-298: `null` when the account never said. */
  ambience?: string | null;
  /** False when the account never saved one: the fields are then the defaults. */
  saved: boolean;
  updated_at?: string | null;
}

export function getAccountAppearance(): Promise<AccountAppearance> {
  return request<AccountAppearance>("/api/me/appearance");
}

/** Replaces the whole choice: the server writes the fields together. */
export function putAccountAppearance(
  body: Pick<AccountAppearance, "color" | "contrast" | "motion" | "rail" | "ambience">,
): Promise<AccountAppearance> {
  return request<AccountAppearance>("/api/me/appearance", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** The menu's lists on the account (D-322). `null`: this account never saved that one. */
export interface AccountNavigation {
  pinned: { href: string; label: string }[] | null;
  recents: { href: string; label: string }[] | null;
  pinned_maps: { id: number; name: string }[] | null;
}

export function getAccountNavigation(): Promise<AccountNavigation> {
  return request<AccountNavigation>("/api/me/navigation");
}

/** Replaces the lists sent; one left out stays as the account has it. */
export function putAccountNavigation(body: Partial<AccountNavigation>): Promise<AccountNavigation> {
  return request<AccountNavigation>("/api/me/navigation", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// --- Envio do laudo por e-mail (D-242) ----------------------------------------

/**
 * How one e-mailing stands; "simulado" is the mock provider: nothing left the server. "na_fila"
 * (D-252) failed for a passing reason and waits for the server's next attempt.
 */
export type LaudoDeliveryStatus = "enviado" | "simulado" | "falhou" | "na_fila";

/** What the dialog sends; the same body previews and sends. */
export interface LaudoSendRequest {
  recipients: string[];
  cc: string[];
  /** Blank: the server's default (study and version). */
  subject?: string | null;
  message?: string | null;
  /** D-249: replies go to the account that sends (the engineer). Default on, on the server. */
  reply_to_engineer?: boolean;
}

/** One row of an issued version's sending history. */
export interface LaudoDelivery {
  id: number;
  issued_report_id: number;
  recipients: string[];
  cc: string[];
  subject: string;
  message: string | null;
  status: LaudoDeliveryStatus;
  provider: string;
  error: string | null;
  created_at: string;
  sent_by: string | null;
  /** The life of the client link (D-243). `sem_link`: the send failed, so there is no link. */
  link_state?: LaudoLinkState;
  expires_at?: string | null;
  revoked_at?: string | null;
  /** How many times the link opened the laudo; no visitor data is kept. */
  open_count?: number;
  first_opened_at?: string | null;
  last_opened_at?: string | null;
  /** SHA-256 of the signed PDF that went attached, when the message carried one. */
  attached_pdf_sha256?: string | null;
  /**
   * D-252: how many times the server tried to hand the message over, how many it may try in all,
   * and when it tries next (only while `na_fila`). "Falhou após N tentativas" is `falhou` with
   * `attempts > 1`.
   */
  attempts?: number;
  max_attempts?: number;
  next_attempt_at?: string | null;
}

export type LaudoLinkState = "ativo" | "vencido" | "revogado" | "sem_link";

/** The message as the server would send it, for the dialog's preview. */
export interface LaudoEmailPreview {
  subject: string;
  html: string;
  text: string;
  attachment_name: string;
  /** True when the attachment is the signed PDF rather than the frozen `.html` (D-243). */
  signed_pdf?: boolean;
  link_expires_at?: string | null;
  provider: string;
  email_configured: boolean;
  /** Where a reply would go (the sending account's e-mail), or null when switched off (D-249). */
  reply_to?: string | null;
}

export function sendLaudo(issuedId: number, body: LaudoSendRequest): Promise<LaudoDelivery> {
  return request<LaudoDelivery>(`/api/exports/laudos/${issuedId}/enviar`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function previewLaudoEmail(
  issuedId: number,
  body: Pick<LaudoSendRequest, "subject" | "message" | "reply_to_engineer">,
): Promise<LaudoEmailPreview> {
  return request<LaudoEmailPreview>(`/api/exports/laudos/${issuedId}/enviar/previa`, {
    method: "POST",
    body: JSON.stringify({ recipients: [], cc: [], ...body }),
  });
}

export function listLaudoDeliveries(issuedId: number): Promise<LaudoDelivery[]> {
  return request<LaudoDelivery[]>(`/api/exports/laudos/${issuedId}/envios`);
}

/** Send an earlier message again with one click (D-249): a new send, with a new link. */
export function resendLaudoDelivery(deliveryId: number): Promise<LaudoDelivery> {
  return request<LaudoDelivery>(`/api/exports/envios/${deliveryId}/reenviar`, { method: "POST" });
}

/** End the client link of one send (D-243): from then on it answers 410. */
export function revokeLaudoDelivery(deliveryId: number): Promise<LaudoDelivery> {
  return request<LaudoDelivery>(`/api/exports/envios/${deliveryId}/revogar`, { method: "POST" });
}

// --- PDF assinado (D-243) ---------------------------------------------------------

/** Every upload of one version's signed PDF, newest (current) first. */
export function listSignedPdfs(issuedId: number): Promise<SignedPdf[]> {
  return request<SignedPdf[]>(`/api/exports/laudos/${issuedId}/pdf/versoes`);
}

/** The current signed PDF, or an earlier upload by its id: a download. */
export function signedPdfUrl(issuedId: number, pdfId?: number): string {
  return `${API_URL}/api/exports/laudos/${issuedId}/pdf${pdfId === undefined ? "" : `/${pdfId}`}`;
}

/**
 * Send the signed PDF as the request body, with progress. `fetch` cannot report upload
 * progress, so this one call uses `XMLHttpRequest`; the body is the file itself (the server
 * checks its first bytes and size while reading), and a failure is an `ApiError` like any other.
 */
export function uploadSignedPdf(
  issuedId: number,
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<SignedPdf> {
  return new Promise<SignedPdf>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `${API_URL}/api/exports/laudos/${issuedId}/pdf?${new URLSearchParams({ nome: file.name })}`,
    );
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("Accept", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress?.(event.loaded / event.total);
    };
    xhr.onerror = () => reject(new ApiError("Falha de rede", 0));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // not JSON: the fallback below speaks
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(1);
        resolve(body as SignedPdf);
        return;
      }
      const detail = readErrorDetail((body as { detail?: unknown } | null)?.detail);
      reject(new ApiError(detail ?? "Falha ao enviar o PDF", xhr.status));
    };
    signal?.addEventListener("abort", () => xhr.abort());
    xhr.send(file);
  });
}

/** Whether laudos can really leave the server: the provider's name and a boolean, no secret. */
export interface EmailStatus {
  email_provider: string;
  email_configured: boolean;
}

export function getEmailStatus(): Promise<EmailStatus> {
  return request<EmailStatus>(`/api/health`);
}

/**
 * Ficha técnica detalhada do material em PDF/HTML, CSV ou XLSX (D-124).
 * HTML abre inline com CSS @media print para impressão em PDF pelo navegador.
 */
export function materialExportUrl(
  materialId: number,
  format: "html" | "csv" | "xlsx",
  unitChoices?: Record<string, string>,
): string {
  return `${API_URL}${withUnits(`/api/exports/materiais/${materialId}.${format}`, unitChoices)}`;
}

// --- CAE material card (D-104) ---------------------------------------------

/**
 * Every key the route `GET /api/exports/materiais/{id}/cae` admits (D-104,
 * D-112, D-119). What each one requires is not copied here: the server lists it
 * (`listCaeFormats`, D-171), so the dialog and the 422 refusal read one registry.
 */
export type CaeFormat =
  | "mapdl"
  | "abaqus"
  | "nastran"
  | "lsdyna"
  | "matml"
  | "nastran-thermal"
  | "lsdyna-thermal"
  | "mapdl-plastic"
  | "abaqus-plastic"
  | "nastran-plastic"
  | "lsdyna-plastic"
  | "mapdl-plastic-temp"
  | "abaqus-plastic-temp"
  | "nastran-plastic-temp"
  | "lsdyna-plastic-temp"
  | "workbench"
  | "workbench-plastic"
  | "workbench-plastic-temp";
export type CaeUnitSystem = "m-kg-s" | "mm-t-s" | "in-lbf-s";

/** One entry of `GET /api/exports/cae/formatos` (D-171). */
export interface CaeFormatSpec {
  key: CaeFormat;
  label: string;
  /** Elastoplastic card (D-119): the route also needs `curva` (and `serie`). */
  plastic: boolean;
  /** Quantities the record must carry; a card missing one is refused (422). */
  required: { key: string; label: string }[];
  plastic_max_points: number | null;
  /** Takes every series of the curve, one table per temperature (D-299): no `serie`. */
  plastic_family: boolean;
  /** The one unit system the file is written in (D-305); absent, the person chooses. */
  unit_system?: CaeUnitSystem | null;
}

/** The formats and what each requires, read from the server's own registry. */
export function listCaeFormats(): Promise<CaeFormatSpec[]> {
  return request<CaeFormatSpec[]>(`/api/exports/cae/formatos`);
}

/** The stress-strain curve and series an elastoplastic card is built from. */
export interface CaePlasticChoice {
  /** Curve id (`curva`). */
  curve: number;
  /** Series position (`serie`); left out when the curve has a single series. */
  series?: number;
}

export function caeExportUrl(
  materialId: number,
  format: CaeFormat,
  units: CaeUnitSystem,
  plastic?: CaePlasticChoice,
): string {
  const query = new URLSearchParams({ formato: format, unidades: units });
  if (plastic) {
    query.set("curva", String(plastic.curve));
    if (plastic.series !== undefined) query.set("serie", String(plastic.series));
  }
  return `${API_URL}/api/exports/materiais/${materialId}/cae?${query}`;
}

/**
 * Fetches the card instead of linking to it, unlike the other exports: a card
 * the record cannot honestly fill is refused with a 422 whose `detail` names
 * what is missing, and a plain link would drop the user on a JSON page. The
 * caller saves the blob under the server's own filename.
 */
export async function downloadCaeCard(
  materialId: number,
  format: CaeFormat,
  units: CaeUnitSystem,
  plastic?: CaePlasticChoice,
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(caeExportUrl(materialId, format, units, plastic), {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Falha ao gerar o cartão de material."),
      res.status,
    );
  }
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  return { blob: await res.blob(), filename: match?.[1] ?? `material-${materialId}.txt` };
}

// --- My Records (P1-4) ------------------------------------------------------

/**
 * Favourites, recents and own records in one request.
 *
 * One call and not three because the page shows them together: separate
 * requests would let one list render against a catalogue the others never saw.
 */
export function getMyRecords(): Promise<MyRecords> {
  return request<MyRecords>(`/api/my-records`);
}

/**
 * Star a record. `PUT`, because starring is idempotent — a second click on a
 * lit star means what the first one meant. Returns the whole space, so the
 * caller never has to re-fetch to stay consistent with it.
 */
export function addFavorite(
  universe: Universe,
  recordId: number,
): Promise<MyRecords> {
  return request<MyRecords>(
    `/api/my-records/favorites/${universe}/${recordId}`,
    {
      method: "PUT",
    },
  );
}

export function removeFavorite(
  universe: Universe,
  recordId: number,
): Promise<MyRecords> {
  return request<MyRecords>(
    `/api/my-records/favorites/${universe}/${recordId}`,
    {
      method: "DELETE",
    },
  );
}

/**
 * Note that the reader just opened a record.
 *
 * Declared by the client rather than recorded inside the datasheet's own GET:
 * a read that writes is un-cacheable and non-idempotent, and an export
 * re-reading a record would quietly reorder the list.
 */
export function touchRecent(
  universe: Universe,
  recordId: number,
): Promise<void> {
  return request<void>(`/api/my-records/recents/${universe}/${recordId}`, {
    method: "POST",
  });
}

/**
 * Rank the catalogue by distance from one material (P2).
 *
 * A POST because the basis is a body, not an identity: "similar in these five
 * respects" is a different question from "similar in these two", and a list of
 * slugs in a query string would make the two share a cache entry.
 */
export function findSimilar(
  materialId: number,
  body: SimilarRequest,
  unitChoices?: Record<string, string>,
): Promise<Similar> {
  // The reading units only print the tolerance bands (D-155); the band is
  // drawn and tested on canonical values by the backend.
  return request<Similar>(withUnits(`/api/materials/${materialId}/similares`, unitChoices), {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Engineering Solver & Performance Index Finder (P2) ---------------------

/**
 * The load-case catalogue: the Finder's own listing.
 *
 * A GET, because browsing cases by facet is a question about the catalogue and
 * nothing about the reader — so it caches, and two people asking get one answer.
 */
/**
 * The numbers the calculators open with (D-216). One answer for cost, eco,
 * battery and solver, read from the backend constants that validate the
 * requests, so no screen keeps a copy of them.
 */
export function getDefaults(): Promise<DefaultsResult> {
  return request<DefaultsResult>("/api/padroes", REVALIDATE);
}

export function listLoadCases(): Promise<LoadCase[]> {
  return request<LoadCase[]>("/api/solver/casos");
}

export function getLoadCase(key: string): Promise<LoadCase> {
  return request<LoadCase>(`/api/solver/casos/${encodeURIComponent(key)}`);
}

/**
 * Dimension every visible material against one brief.
 *
 * A POST like `findSimilar`, and for the same reason: the brief is a body of
 * design numbers, and putting them in a query string would make two different
 * questions share a cache entry.
 */
export function solveBrief(body: SolveRequest): Promise<SolveResult> {
  return request<SolveResult>("/api/solver/resolver", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Part Cost Estimator (P3) -----------------------------------------------

/**
 * Price one part across every process that can make it.
 *
 * A POST like `solveBrief`: the brief is a body of design and shop numbers, and
 * a query string would make two different questions share a cache entry.
 */
export function estimatePartCost(body: CostRequest): Promise<CostResult> {
  return request<CostResult>("/api/custo/estimar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** The cost × batch curve of each compared material, on one shared frame (D-234). */
export function estimateCostCurves(body: CostCurvesRequest): Promise<CostCurves> {
  return request<CostCurves>("/api/custo/curvas", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Eco Audit (P3) ---------------------------------------------------------

export function listTransportModes(): Promise<TransportMode[]> {
  return request<TransportMode[]>("/api/eco/modais");
}

/** The seven end-of-life routes, each with how many materials can price it. */
export function listEndOfLifeRoutes(): Promise<EndOfLifeRouteInfo[]> {
  return request<EndOfLifeRouteInfo[]>("/api/eco/rotas-fim-de-vida");
}

/**
 * A POST like the solver's and the estimator's: the brief is a body of design
 * numbers, and a query string would make two different questions share a cache
 * entry.
 */
export function runEcoAudit(body: EcoAuditRequest): Promise<EcoAuditResult> {
  return request<EcoAuditResult>("/api/eco/auditar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/**
 * The audit as a file (D-172): the same brief the screen ran, re-run on the
 * server and handed back as CSV, XLSX, HTML, DOCX or PPTX.
 *
 * Fetched rather than linked, like the CAE card: the brief is a body (a POST,
 * as `/auditar` is), and a brief the audit refuses comes back as a 4xx whose
 * `detail` has to reach the user, not a JSON page in a new tab. The caller
 * saves the blob under the server's own filename. HTML is saved too, never
 * rendered from a blob: a blob page would run on the app's own origin, which
 * the API's `default-src 'none'` policy does not cover.
 */
export async function downloadEcoAudit(
  body: EcoAuditRequest,
  format: ExportFormat,
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(`${API_URL}/api/eco/exportar.${format}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Falha ao gerar o arquivo da auditoria."),
      res.status,
    );
  }
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  return {
    blob: await res.blob(),
    filename: match?.[1] ?? `auditoria-ambiental.${format}`,
  };
}

export function compareEcoAudits(
  body: EcoComparisonRequest,
): Promise<EcoComparisonResult> {
  return request<EcoComparisonResult>("/api/eco/comparar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Synthesizer (P3) -------------------------------------------------------

export function listSynthesisKinds(): Promise<SynthesisKindInfo[]> {
  return request<SynthesisKindInfo[]>("/api/sintetizar/tipos");
}

/** O que a receita produziria, sem gravar nada. */
export function previewSynthesis(
  body: SynthesisRequest,
): Promise<SynthesisPreview> {
  return request<SynthesisPreview>("/api/sintetizar/previa", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Um índice ao longo da receita (D-144); nada é gravado. */
export function sweepSynthesis(body: SweepRequest): Promise<SweepResult> {
  return request<SweepResult>("/api/sintetizar/varredura", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function createSynthesis(
  body: SynthesisRequest,
): Promise<SynthesisResult> {
  return request<SynthesisResult>("/api/sintetizar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Battery Designer (P4 / Módulo S) ---------------------------------------

export function listBatteryChemistries(): Promise<BatteryChemistry[]> {
  return request<BatteryChemistry[]>("/api/baterias/quimicas");
}

export function getBatteryRagone(): Promise<RagoneResult> {
  return request<RagoneResult>("/api/baterias/ragone");
}

export function getBatteryChemistry(slug: string): Promise<BatteryChemistry> {
  return request<BatteryChemistry>(
    `/api/baterias/quimicas/${encodeURIComponent(slug)}`,
  );
}

export function listBatteryArchetypes(): Promise<ApplicationArchetype[]> {
  return request<ApplicationArchetype[]>("/api/baterias/arquetipos");
}

export function designBatteryPack(
  body: PackDesignRequest,
): Promise<PackDesignResult> {
  return request<PackDesignResult>("/api/baterias/dimensionar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function compareBatteries(
  body: BatteryComparisonRequest,
): Promise<BatteryComparisonResult> {
  return request<BatteryComparisonResult>("/api/baterias/comparar", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Cadernos (D-92) ----------------------------------------------------------

const nb = (id: number) => `/api/notebooks/${id}`;

export function listNotebooks(archived = false): Promise<NotebookSummary[]> {
  return request<NotebookSummary[]>(archived ? "/api/notebooks?archived=true" : "/api/notebooks");
}

export function createNotebook(title?: string, template?: NotebookTemplateId): Promise<Notebook> {
  return request<Notebook>("/api/notebooks", {
    method: "POST",
    body: JSON.stringify({ ...(title ? { title } : {}), ...(template ? { template } : {}) }),
  });
}

/** D-235b: the ready-made notebooks offered when one is created. */
export function listNotebookTemplates(): Promise<NotebookTemplate[]> {
  return request<NotebookTemplate[]>("/api/notebooks/templates");
}

/** D-235b: every note of the notebook, in the student's new order. */
export function reorderNotebookNotes(id: number, ids: number[]): Promise<NotebookNote[]> {
  return request<NotebookNote[]>(`${nb(id)}/notes/order`, {
    method: "PUT",
    body: JSON.stringify({ ids }),
  });
}

export function getNotebook(id: number): Promise<Notebook> {
  return request<Notebook>(nb(id));
}

export function updateNotebook(id: number, patch: NotebookUpdate): Promise<Notebook> {
  return request<Notebook>(nb(id), { method: "PATCH", body: JSON.stringify(patch) });
}

export function duplicateNotebook(id: number, withConversation = false): Promise<Notebook> {
  return request<Notebook>(
    `${nb(id)}/duplicate${withConversation ? "?with_conversation=true" : ""}`,
    { method: "POST" },
  );
}

/** D-233: archive (or bring back) several notebooks at once; all or none. */
export function batchArchiveNotebooks(
  ids: number[],
  archived: boolean,
): Promise<NotebookSummary[]> {
  return request<NotebookSummary[]>("/api/notebooks/batch-archive", {
    method: "POST",
    body: JSON.stringify({ ids, archived }),
  });
}

/** One batch of "Esvaziar o arquivo" (D-249): how many went, and how many are still archived. */
export interface EmptiedArchiveBatch {
  deleted: number;
  /** Absent on a server from before D-249, which deleted everything in one go. */
  remaining?: number;
}

/**
 * D-236, D-249: delete for good a batch of the caller's archived notebooks, all or none per batch.
 * `expected` is the count the person confirmed (at first the whole archive, then the `remaining`
 * of the previous batch); the server answers 409 (and deletes nothing) if it changed. Repeat with
 * `remaining` until it is zero: `lib/emptyArchive.ts` does that, with progress.
 */
export function emptyNotebookArchive(expected: number): Promise<EmptiedArchiveBatch> {
  return request<EmptiedArchiveBatch>(`/api/notebooks/archived?expected=${expected}`, {
    method: "DELETE",
  });
}

export function deleteNotebook(id: number): Promise<void> {
  return request<void>(nb(id), { method: "DELETE" });
}

export function addNotebookText(
  id: number,
  title: string,
  text: string,
): Promise<NotebookSource> {
  return request<NotebookSource>(`${nb(id)}/sources/text`, {
    method: "POST",
    body: JSON.stringify({ title, text }),
  });
}

export function addNotebookAppSource(
  id: number,
  kind: "ficha" | "estudo",
  recordId: number,
): Promise<NotebookSource> {
  return request<NotebookSource>(`${nb(id)}/sources/app`, {
    method: "POST",
    body: JSON.stringify({ kind, record_id: recordId }),
  });
}

/**
 * Upload one file with progress.
 *
 * XHR and not `fetch`: `fetch` still has no upload progress in browsers, and a
 * 15 MB PDF on a school's Wi-Fi with no sign of life reads as a frozen page.
 * Same-origin cookie rules as `request` (`withCredentials`).
 */
export function uploadNotebookSource(
  id: number,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<NotebookSource> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}${nb(id)}/sources/upload`);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let body: { detail?: unknown } | null = null;
      try {
        body = JSON.parse(xhr.responseText) as { detail?: unknown };
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body) {
        resolve(body as unknown as NotebookSource);
        return;
      }
      reject(
        new ApiError(
          readErrorDetail(body?.detail) ?? `Falha no envio de ${file.name}`,
          xhr.status,
        ),
      );
    };
    xhr.onerror = () => reject(new ApiError(`Falha de rede ao enviar ${file.name}`, 0));
    xhr.send(form);
  });
}

export function getNotebookSource(id: number, sourceId: number): Promise<NotebookSourceDetail> {
  return request<NotebookSourceDetail>(`${nb(id)}/sources/${sourceId}`);
}

export function updateNotebookSource(
  id: number,
  sourceId: number,
  patch: { title?: string; selected?: boolean },
): Promise<NotebookSource> {
  return request<NotebookSource>(`${nb(id)}/sources/${sourceId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function selectAllNotebookSources(
  id: number,
  selected: boolean,
): Promise<NotebookSource[]> {
  return request<NotebookSource[]>(`${nb(id)}/sources/selection`, {
    method: "PUT",
    body: JSON.stringify({ selected }),
  });
}

export function deleteNotebookSource(id: number, sourceId: number): Promise<void> {
  return request<void>(`${nb(id)}/sources/${sourceId}`, { method: "DELETE" });
}

export function listNotebookMessages(id: number): Promise<NotebookMessage[]> {
  return request<NotebookMessage[]>(`${nb(id)}/messages`);
}

export function clearNotebookMessages(id: number): Promise<void> {
  return request<void>(`${nb(id)}/messages`, { method: "DELETE" });
}

export function askNotebook(id: number, question: string): Promise<NotebookChat> {
  return request<NotebookChat>(`${nb(id)}/chat`, {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

export function summarizeNotebook(id: number): Promise<Notebook> {
  return request<Notebook>(`${nb(id)}/summary`, { method: "POST" });
}

export function addNotebookNote(
  id: number,
  note: { title?: string; body?: string },
): Promise<NotebookNote> {
  return request<NotebookNote>(`${nb(id)}/notes`, {
    method: "POST",
    body: JSON.stringify(note),
  });
}

export function updateNotebookNote(
  id: number,
  noteId: number,
  patch: { title?: string; body?: string },
): Promise<NotebookNote> {
  return request<NotebookNote>(`${nb(id)}/notes/${noteId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteNotebookNote(id: number, noteId: number): Promise<void> {
  return request<void>(`${nb(id)}/notes/${noteId}`, { method: "DELETE" });
}

export function saveAnswerAsNote(id: number, messageId: number): Promise<NotebookNote> {
  return request<NotebookNote>(`${nb(id)}/messages/${messageId}/note`, { method: "POST" });
}

// --- Fontes externas (D-97) ----------------------------------------------------
//
// Every call that fetches or searches is a POST: it spends the student's daily
// quota of outside requests, and the server re-fetches by `key` rather than
// trusting any text sent from here.

/** What is switched on — link, video, articles, Wikipedia, web — and why not. */
export function getSourceCapabilities(): Promise<NotebookSourceCapabilities> {
  return request<NotebookSourceCapabilities>("/api/notebooks/source-capabilities");
}

/** A web page by its address; the server fetches and reads it. */
export function addUrlSource(id: number, url: string): Promise<NotebookSource> {
  return request<NotebookSource>(`${nb(id)}/sources/url`, {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

/**
 * A YouTube video. Without `transcript` the answer comes back with
 * `needs_transcript` and no source: YouTube does not let a server fetch it.
 */
export function addYoutubeSource(
  id: number,
  body: NotebookYoutubeSourceRequest,
): Promise<NotebookYoutubeResult> {
  const payload: NotebookYoutubeSourceRequest = body.transcript
    ? { url: body.url, transcript: body.transcript }
    : { url: body.url };
  return request<NotebookYoutubeResult>(`${nb(id)}/sources/youtube`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function searchSources(id: number, body: NotebookSearchRequest): Promise<NotebookSearch> {
  return request<NotebookSearch>(`${nb(id)}/search`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** One search result, added by its `key`. */
export function addExternalSource(
  id: number,
  body: NotebookExternalSourceRequest,
): Promise<NotebookSource> {
  return request<NotebookSource>(`${nb(id)}/sources/external`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// --- Estúdio (D-94) ------------------------------------------------------------

export function getStudioCatalog(): Promise<StudioCatalog> {
  return request<StudioCatalog>("/api/notebooks/studio-catalog");
}

export function listStudio(id: number): Promise<StudioList> {
  return request<StudioList>(`${nb(id)}/studio`);
}

/** Starts a generation: answers at once with the artifact `gerando`. */
export function createStudioArtifact(id: number, body: StudioRequest): Promise<StudioArtifact> {
  return request<StudioArtifact>(`${nb(id)}/studio`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getStudioArtifact(id: number, artifactId: number): Promise<StudioArtifact> {
  return request<StudioArtifact>(`${nb(id)}/studio/${artifactId}`);
}

export function renameStudioArtifact(
  id: number,
  artifactId: number,
  title: string,
): Promise<StudioArtifact> {
  return request<StudioArtifact>(`${nb(id)}/studio/${artifactId}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export function deleteStudioArtifact(id: number, artifactId: number): Promise<void> {
  return request<void>(`${nb(id)}/studio/${artifactId}`, { method: "DELETE" });
}

export function saveStudioArtifactAsNote(id: number, artifactId: number): Promise<NotebookNote> {
  return request<NotebookNote>(`${nb(id)}/studio/${artifactId}/note`, { method: "POST" });
}

/** A plain link: the browser honours the API's `Content-Disposition`. */
export function studioExportUrl(id: number, artifactId: number, format: StudioExport): string {
  return `${API_URL}${nb(id)}/studio/${artifactId}/export.${format}`;
}

// --- Projects with parts (D-257) -------------------------------------------------------------

/** The reader's projects, most recently changed first. */
export function listAssemblies(): Promise<import("./types").AssemblyBrief[]> {
  return request(`/api/assemblies`);
}

/** One project: its parts and what they add up to, from the catalogue as it stands. */
export function getAssembly(id: number): Promise<import("./types").Assembly> {
  return request(`/api/assemblies/${id}`);
}

/** D-260: each part's material against the requirements of its study, judged by the server. */
export function getAssemblyTrial(id: number): Promise<import("./types").AssemblyTrial> {
  return request(`/api/assemblies/${id}/trial`);
}

export function createAssembly(name: string): Promise<import("./types").Assembly> {
  return request(`/api/assemblies`, { method: "POST", body: JSON.stringify({ name }) });
}

export function updateAssembly(
  id: number,
  patch: { name?: string; description?: string | null },
): Promise<import("./types").Assembly> {
  return request(`/api/assemblies/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export function deleteAssembly(id: number): Promise<void> {
  return request<void>(`/api/assemblies/${id}`, { method: "DELETE" });
}

/** Every write to a part answers the whole project, with the sums redone by the server. */
export function addAssemblyPart(
  id: number,
  part: import("./types").AssemblyPartInput,
): Promise<import("./types").Assembly> {
  return request(`/api/assemblies/${id}/parts`, { method: "POST", body: JSON.stringify(part) });
}

export function updateAssemblyPart(
  id: number,
  partId: number,
  patch: import("./types").AssemblyPartPatch,
): Promise<import("./types").Assembly> {
  return request(`/api/assemblies/${id}/parts/${partId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteAssemblyPart(id: number, partId: number): Promise<import("./types").Assembly> {
  return request(`/api/assemblies/${id}/parts/${partId}`, { method: "DELETE" });
}

// --- The tray (D-258). Every write answers the whole tray. ----------------------------------

export function getTray(): Promise<import("./types").Tray> {
  return request(`/api/tray`);
}

/** Puts one or several things in the tray; one already there stays where it is. */
export function putTrayItems(items: import("./types").TrayItemInput[]): Promise<import("./types").Tray> {
  return request(`/api/tray/items`, { method: "PUT", body: JSON.stringify({ items }) });
}

export function updateTrayItem(
  id: number,
  patch: { compartment?: import("./types").TrayCompartment; position?: number },
): Promise<import("./types").Tray> {
  return request(`/api/tray/items/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export function removeTrayItem(id: number): Promise<import("./types").Tray> {
  return request(`/api/tray/items/${id}`, { method: "DELETE" });
}

export function clearTray(): Promise<import("./types").Tray> {
  return request(`/api/tray`, { method: "DELETE" });
}
