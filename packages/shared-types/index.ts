// Shared API contract types for MaterialSelect.
//
// Canonical (D-16/M4): apps/web imports this workspace package directly
// (`@materialselect/shared-types`, transpiled via next.config.mjs) instead of
// mirroring it — a manual copy used to drift silently until the typechecker
// caught it (see the M4 entry in docs/TODO.md for the field it missed).
// Mirrors the backend Pydantic schemas in apps/api/app/schemas.

export type PropertyCategory =
  | "FISICA"
  | "MECANICA"
  | "TERMICA"
  | "ELETRICA"
  | "AMBIENTAL"
  | "ECONOMICA";

export type DataQuality = "MEDIDO" | "IMPORTADO" | "CALCULADO" | "ESTIMADO";

export type BetterDirection = "HIGHER" | "LOWER" | "NEUTRAL";

export type ValueKind = "scalar" | "interval" | "missing";

export interface PropertyValueOut {
  property_slug: string;
  property_name: string;
  symbol: string | null;
  category: PropertyCategory;
  is_missing: boolean;
  is_interval: boolean;
  value_scalar: number | null;
  value_min: number | null;
  value_max: number | null;
  value_typical: number | null;
  original_unit: string | null;
  normalized_value: number | null;
  canonical_unit: string | null;
  conversion_method: string | null;
  uncertainty: number | null;
  measurement_condition: string | null;
  notes: string | null;
  data_quality: DataQuality;
  source_label: string | null;
  /** A partir de que nível de profundidade (1–3) esta linha aparece (D-127). */
  min_level?: number;
  /**
   * A mesma medida, lida na unidade do leitor (D-70).
   *
   * **Acrescentada, nunca substituta.** Os campos acima guardam o que a fonte
   * disse e como aquilo virou canônico; estes guardam como o leitor pediu para
   * ler. `display_unit` é a unidade em que os `display_*` estão — pode ser a
   * canônica, e aí os dois conjuntos coincidem.
   */
  display_unit: string | null;
  display_value: number | null;
  display_min: number | null;
  display_max: number | null;
  display_typical: number | null;
  display_uncertainty: number | null;
}

export interface PropertyGroup {
  category: PropertyCategory;
  properties: PropertyValueOut[];
}

/** A material's values counted by provenance. `missing` is absence, not a quality. */
export interface DataQualitySummary {
  medido: number;
  importado: number;
  /** D-302. Absent when the API in service predates it: read as none. */
  calculado?: number;
  estimado: number;
  missing: number;
}

/**
 * D-105 (TM2): the naming system a designation belongs to. A closed vocabulary,
 * so `norma:XYZ` is an error rather than zero results.
 */
export type DesignationSystem =
  | "UNS"
  | "AISI_SAE"
  | "ASTM"
  | "EN"
  | "ISO"
  | "DIN"
  | "JIS"
  | "GB"
  | "ABNT"
  | "COMERCIAL";

/** A designation as the catalogue list shows it. */
export interface DesignationBrief {
  system: DesignationSystem;
  /** How the system is written ("AISI/SAE", "Nome comercial"). */
  system_label: string;
  /** As the source wrote it. */
  code: string;
}

/**
 * A designation on the sheet, with its source. No equivalence field: two
 * records sharing a code are not thereby the same material (TM1).
 */
export interface Designation extends DesignationBrief {
  /** D-299: the stored row, for editing it alone. */
  id?: number;
  source_id?: number;
  region: string | null;
  source_label: string;
  citation: string | null;
  is_demo: boolean;
}

/** How closely a source says two designations correspond (D-115, TM1). */
export type EquivalenceKind = "EQUIVALENTE" | "APROXIMADA" | "SIMILAR";

/** One designation of a declared group, with the material that carries it. */
export interface EquivalenceMember {
  designation_id: number;
  system: DesignationSystem;
  system_label: string;
  code: string;
  region: string | null;
  material_id: number;
  material_name: string;
  /** The material was withdrawn from the catalogue; the declaration stays. */
  material_is_active: boolean;
  /** One of the designations of the material whose sheet is open. */
  is_self: boolean;
}

/**
 * What a source declares about a set of designations (D-115, TM1): the kind and
 * the source are always present. Never inferred from a name or a shared code.
 */
export interface EquivalenceGroup {
  id: number;
  kind: EquivalenceKind;
  kind_label: string;
  /** What the word means as the source's claim. */
  kind_meaning: string;
  source_id: number;
  source_label: string;
  license_label: string | null;
  citation: string | null;
  note: string | null;
  is_demo: boolean;
  members: EquivalenceMember[];
}

/** Empty `groups` means none declared — written on the sheet, never blank. */
export interface MaterialEquivalences {
  material_id: number;
  groups: EquivalenceGroup[];
}

/**
 * What a composition row says: a number (`faixa` — a range, a single bound or a
 * nominal value), `resto` (balance, never computed) or `ausente` (the source
 * gave no value). The last two never carry a number.
 */
export type CompositionState = "faixa" | "resto" | "ausente";

/**
 * One element of a material's chemical composition (D-105), in mass percent.
 * `value_*` are what the source wrote in `original_unit`; `normalized_*` are
 * mass percent. A bound the source did not state is `null` — "C ≤ 0,08" has
 * no minimum, and it is not 0.
 */
export interface CompositionEntry {
  /** TM2-g (D-255): the stored row, which the per-row edit and removal address. */
  id?: number | null;
  element: string;
  element_name: string;
  atomic_number: number;
  state: CompositionState;
  /**
   * TM2-c (D-117): the condition the source states this row for ("fundido",
   * "laminado"); `null` is "no condition stated". Rows sharing it form one
   * composition. Optional on the wire for payloads written before TM2-c.
   */
  condition_label?: string | null;
  value_min: number | null;
  value_max: number | null;
  value_nominal: number | null;
  original_unit: string | null;
  normalized_min: number | null;
  normalized_max: number | null;
  normalized_nominal: number | null;
  canonical_unit: string | null;
  conversion_method: string | null;
  notes: string | null;
  data_quality: DataQuality;
  /** TM2-f (D-255): the registered source, so the form can offer it again. */
  source_id?: number | null;
  source_label: string;
  citation: string | null;
  is_demo: boolean;
}

/**
 * One element being written (TM2-a). `resto` and `ausente` carry no number.
 * TM2-f (D-255): the source is a registered one (`source_id`) or a label
 * (`source_label`), never both; the quality is said, never assumed. A row
 * replacing a stored one of the same element and condition may leave either
 * out to keep the stored value; a new row without them is refused (400).
 */
export interface CompositionEntryIn {
  element: string;
  state: CompositionState;
  /** TM2-c: blank or absent is "no condition stated". */
  condition_label?: string | null;
  value_min?: number | null;
  value_max?: number | null;
  value_nominal?: number | null;
  unit?: string | null;
  source_id?: number | null;
  source_label?: string | null;
  citation?: string | null;
  notes?: string | null;
  data_quality?: DataQuality | null;
}

/** Why the atomic percent of a composition could not be derived (D-117). */
export type AtomicAbsentReason =
  | "sem_composicao"
  | "resto_declarado"
  | "declarado_ausente"
  | "sem_massa_atomica"
  | "soma_incompleta"
  | "soma_acima_de_100";

/**
 * One element's atomic percent, **derived** by the backend from the mass
 * percent and the IUPAC standard atomic weights: the interval its declared
 * mass range reaches (`atomic_min === atomic_max` for a point).
 */
export interface AtomicEntry {
  element: string;
  atomic_min: number;
  atomic_max: number;
}

/**
 * The derived atomic percent of one composition (one condition), or — when
 * `reason` is set — its absence, with `message` saying why. Never estimated,
 * never renormalized; `label` is always "derivada".
 */
export interface AtomicComposition {
  condition_label: string | null;
  label: string;
  basis: string;
  entries: AtomicEntry[];
  reason: AtomicAbsentReason | null;
  message: string | null;
}

/** One designation being written (TM2-a). */
export interface DesignationIn {
  system: DesignationSystem;
  code: string;
  region?: string | null;
  source_id?: number;
  source_label?: string;
  citation?: string | null;
}

/** Why a composition condition could not be decided, counted per material. */
export interface UndeterminedBreakdown {
  sem_composicao: number;
  /** TM2-c: the material has compositions, none for the condition asked. */
  sem_composicao_na_condicao?: number;
  elemento_nao_declarado: number;
  declarado_ausente: number;
  resto_sem_numero: number;
  /** D-305: asked in `at%` over a composition that does not close at 100 %. */
  atomico_nao_derivado?: number;
}

/** How one `comp:` condition came out over the whole visible catalogue. */
export interface CompositionCondition {
  label: string;
  element: string;
  element_name: string;
  satisfied: number;
  not_satisfied: number;
  undetermined: number;
  undetermined_by_reason: UndeterminedBreakdown;
}

/**
 * What a search with `comp:` states besides its rows: which rule ran (reach),
 * and how many materials were left out because the data was absent.
 */
export interface CompositionSearchReport {
  rule: string;
  conditions: CompositionCondition[];
  undetermined: number;
  without_composition: number;
}

/**
 * D-217: how many materials each chip value would leave, the other chips
 * applied. `classe` counts a class and everything under it; a value no
 * material has is absent, never zero.
 */
export interface CatalogFacets {
  classe: Record<string, number>;
  subclasse: Record<string, number>;
  qualidade: Record<string, number>;
  /** `"true"`/`"false"`. */
  demo: Record<string, number>;
}

/** `GET /api/materials/busca` — the catalogue search with its report. */
export interface MaterialSearch {
  items: MaterialListItem[];
  /** Every material that matched the query and the chips (D-217). */
  total: number;
  /** D-217: where the page starts and how long it is (`null`: all of them). */
  offset?: number;
  limit?: number | null;
  /** D-217: only when asked with `facetas=true`. */
  facets?: CatalogFacets | null;
  /** Present only when the query asked about composition. */
  composition: CompositionSearchReport | null;
  /** D-309: cristais calculados por DFT que ficaram de fora. */
  computed_left_out?: number;
}

/**
 * D-217: the value the catalogue was ordered by, in the reader's unit.
 * `value` is `null` when the material has none — `is_missing` says it was
 * recorded as absent. Never 0.
 */
export interface SortValue {
  property_slug: string;
  value: number | null;
  unit: string | null;
  is_missing: boolean;
}

/** D-298: one of the few properties an envelope shows, with its name and the value's own quality. */
export interface KeyValue extends SortValue {
  property_name: string;
  quality: DataQuality | null;
}

export interface MaterialListItem {
  id: number;
  name: string;
  class_name: string;
  class_slug: string;
  subclass: string | null;
  is_demo: boolean;
  /** D-265: a resposta usa dado de demonstração (material ou fonte); a tela mostra o selo. */
  includes_demo?: boolean;
  /**
   * P1-4: whether this material is a record of the signed-in person's own,
   * rather than part of the shared catalogue. A boolean and not an owner id:
   * a reader only ever sees shared rows and their own, so "has an owner" and
   * "is mine" are the same fact — and the boolean identifies nobody.
   */
  is_own_record: boolean;
  keywords: string[];
  quality: DataQualitySummary;
  /** D-105: the codes, so a card can show the one a reader searched for. */
  designations: DesignationBrief[];
  /** TM6: contagem de propriedades com referência bibliográfica associada. */
  reference_count?: number;
  /** D-217: only when the catalogue was ordered by a property. */
  sort_value?: SortValue | null;
  /** D-298: only when the search was asked for them (`resumo`). */
  key_values?: KeyValue[];
}

export interface MaterialDetail {
  id: number;
  name: string;
  class_id: number;
  class_name: string;
  class_slug: string;
  subclass: string | null;
  description: string | null;
  is_demo: boolean;
  /** D-265: a resposta usa dado de demonstração (material ou fonte); a tela mostra o selo. */
  includes_demo?: boolean;
  is_active: boolean;
  /** Same flag, same reason, as on `MaterialListItem`. */
  is_own_record: boolean;
  /** TM2-a: from the licensed official catalogue; composition/designations are read-only. */
  is_official?: boolean;
  keywords: string[];
  property_groups: PropertyGroup[];
  /**
   * The processes this material can be made with (P0-2) — the datasheet half of
   * the material↔process join. Always present; an empty array means no process
   * is linked, which the sheet writes out rather than rendering as a dash.
   */
  processes: Process[];
  /**
   * D-105 (TM2). Always present; an empty array is "none registered", which
   * the sheet writes out — never a 0 % composition.
   */
  designations: Designation[];
  composition: CompositionEntry[];
  /**
   * TM2-c (D-117): one block per condition present in `composition`, no
   * condition first. Optional on the wire for payloads written before TM2-c.
   */
  atomic_composition?: AtomicComposition[];
  /** D-122: the record this one was duplicated from, while it is still readable. */
  copied_from?: { id: number; name: string } | null;
  /**
   * D-233: each source the sheet cites, once, with the recorded bibliographic
   * fields and the ABNT text the **server** built from them. Optional on the wire
   * for cached payloads written before D-233.
   */
  sources?: SourceReference[];
}

/** A source as the sheet cites it (D-233). Every field but `label`/`abnt` is `null` when not recorded. */
export interface SourceReference {
  id: number;
  label: string;
  reference: string | null;
  authors: string | null;
  title: string | null;
  publisher: string | null;
  year: number | null;
  url: string | null;
  /** ISO date (`2026-11-13`). */
  accessed_on: string | null;
  /** The reference in ABNT form, only from recorded fields. The screen copies it, never edits it. */
  abnt: string;
}

/** A source as the Admin lists it (D-244): the citation fields plus what registered it. */
export interface SourceRecord extends SourceReference {
  is_demo: boolean;
  license_label: string | null;
  license_url: string | null;
  contains_third_party_data: boolean;
  reviewed_by_email: string | null;
  /** ISO timestamp. */
  reviewed_at: string | null;
  /**
   * How many stored rows cite this source (D-249): values, curves, composition, designations and
   * the rest. `0` is a source nobody cites, the only kind that can be deleted.
   */
  citations?: number | null;
}

/** A node of the process taxonomy — the process-side twin of `MaterialClass`. */
export interface ProcessClass {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  description: string | null;
  /** Processes filed *directly* here, so an empty folder reads as empty. */
  process_count: number;
}

/**
 * What *shape* of value a process attribute holds (P0-4).
 *
 * Load-bearing, not descriptive: the engine compares an `ENVELOPE` by reach
 * (a process that shapes 0,1–10 kg meets "≥ 5 kg") and an `ESCALAR` by its own
 * value, and a `DISCRETO` attribute answers set membership instead. It is what
 * decides which editor to draw and which operators can apply, before any value
 * exists.
 */
export type ProcessAttributeKind = "ESCALAR" | "ENVELOPE" | "DISCRETO";

/** One process attribute definition (P0-4) — the catalogue a limit stage over
 * processes selects on. */
export interface ProcessAttribute {
  id: number;
  name: string;
  slug: string;
  symbol: string | null;
  description: string | null;
  kind: ProcessAttributeKind;
  /** The identifier this attribute takes inside an index expression (D-84).
   * Sent by the backend so the screen never re-derives `safe_variable`. */
  variable: string;
  physical_dimension: string;
  /** Null exactly when `kind` is `DISCRETO` — a label has no unit. */
  canonical_unit: string | null;
  accepted_units: string[];
  /** The closed vocabulary of a discrete attribute; empty otherwise. */
  allowed_labels: string[];
  better_direction: BetterDirection;
}

/**
 * An ordinal material property (D-126): a closed scale of levels, worst first
 * ("Muito pobre < … < Excelente"). It has no unit and no magnitude, so it never
 * reaches an axis, a ranking or an index — only the minimum-level criterion.
 */
export interface OrdinalProperty {
  slug: string;
  name: string;
  description: string | null;
  kind: "ORDINAL";
  levels: string[];
  /** The scale as a sentence, from the backend. */
  scale_text: string;
  is_demo: boolean;
}

/** One level of a scale and what depends on it (D-251): what the curator must know to edit it. */
export interface OrdinalScaleLevel {
  id: number;
  label: string;
  rank: number;
  /** Materials that hold exactly this level: it cannot be removed while any does. */
  value_count: number;
  /** Saved studies asking "at least this level": it cannot be renamed or removed. */
  study_count: number;
  /** Use scenarios of the project's table that ask for this label. */
  scenario_count: number;
}

export interface OrdinalScale {
  slug: string;
  name: string;
  description: string | null;
  levels: OrdinalScaleLevel[];
  scale_text: string;
  is_demo: boolean;
}

/** The scale as the curator wants it, worst level first; a level without `id` is new. */
export interface OrdinalScaleUpdate {
  name?: string;
  description?: string | null;
  levels: { id?: number; label: string }[];
}

/** The level one material holds on one ordinal property — or a written absence. */
export interface MaterialOrdinalValue {
  slug: string;
  name: string;
  status: "nivel" | "ausente" | "sem_dado";
  status_text: string;
  level: string | null;
  rank: number | null;
  scale: string[];
  source_label: string | null;
  data_quality: string | null;
  measurement_condition: string | null;
  notes: string | null;
  is_demo: boolean;
}

export interface MaterialOrdinalValues {
  material_id: number;
  material_name: string;
  values: MaterialOrdinalValue[];
}

/** One attribute value of one process, with its provenance (P0-4). */
export interface ProcessAttributeValue {
  attribute_id: number;
  attribute_name: string;
  attribute_slug: string;
  kind: ProcessAttributeKind;
  value_scalar: number | null;
  value_min: number | null;
  value_max: number | null;
  value_typical: number | null;
  labels: string[];
  original_unit: string | null;
  normalized_value: number | null;
  normalized_min: number | null;
  normalized_max: number | null;
  canonical_unit: string | null;
  conversion_method: string | null;
  uncertainty: number | null;
  measurement_condition: string | null;
  notes: string | null;
  source_label: string | null;
  data_quality: DataQuality;
  /** The fourth state of data quality (D-24): render a written label, never 0. */
  is_missing: boolean;
  /**
   * A mesma medida, lida na unidade do leitor (D-70).
   *
   * **Acrescentada, nunca substituta.** Os campos acima guardam o que a fonte
   * disse e como aquilo virou canônico; estes guardam como o leitor pediu para
   * ler. `display_unit` é a unidade em que os `display_*` estão — pode ser a
   * canônica, e aí os dois conjuntos coincidem.
   */
  display_unit: string | null;
  display_value: number | null;
  display_min: number | null;
  display_max: number | null;
  display_typical: number | null;
  display_uncertainty: number | null;
}

/**
 * A taxonomy folder named just enough to link to it — one breadcrumb step (P1-4).
 *
 * The same shape in both universes, because a breadcrumb asks the same thing of
 * each: what is this folder called, and what is its slug.
 */
export interface ClassRef {
  id: number;
  name: string;
  slug: string;
}

/**
 * The prose a family record carries (P1-4).
 *
 * `null` means **nobody wrote it** — a different state from an empty string,
 * which would read as "this family has no applications". The screen renders the
 * first as a written absence (D-24) and must never collapse the two.
 */
export interface FamilyProse {
  applications: string | null;
  characteristics: string | null;
}

/** One material family read as a record rather than a label (P1-4). */
export interface MaterialClassDetail extends MaterialClass, FamilyProse {
  /** Root→parent, this folder **excluded**: the page is not a link to itself. */
  ancestors: ClassRef[];
  /** Direct subfolders only — grandchildren belong to the child's own page. */
  children: MaterialClass[];
  /**
   * This folder and everything below it. What tells a pure branch
   * (`material_count` 0 by design) from an empty one, and so what gives the
   * reader a reason to open it.
   */
  descendant_material_count: number;
}

/** One process family read as a record (P1-4) — D-57's symmetry, field for field. */
export interface ProcessClassDetail extends ProcessClass, FamilyProse {
  ancestors: ClassRef[];
  children: ProcessClass[];
  descendant_process_count: number;
  /**
   * The active processes filed directly here. Carried on the record because —
   * unlike materials, which the catalogue lists through its own endpoint —
   * nothing else lists the processes of one folder.
   */
  processes: Process[];
}

/** A manufacturing process in the catalogue (P0-2). */
export interface Process {
  id: number;
  name: string;
  slug: string;
  class_id: number;
  class_name: string;
  class_slug: string;
  description: string | null;
  is_demo: boolean;
  /** D-320: the reader's own record, the only kind the app edits. */
  is_own_record?: boolean;
  /** How many catalogued materials this process applies to. */
  material_count: number;
}

/** One column of the material × process matrix: a root material class (D-219). */
export interface ProcessMatrixColumn {
  slug: string;
  name: string;
  material_count: number;
}

/** A numeric capability in canonical units; null bounds are absence, never 0. */
export interface ProcessCapability {
  minimum: number | null;
  maximum: number | null;
  unit: string | null;
}

export interface ProcessMatrixRow {
  process: Process;
  /** Root class slug -> materials of it this process serves; a class not listed has none. */
  counts: Record<string, number>;
  mass: ProcessCapability;
  thickness: ProcessCapability;
  /** Economic batch (a count); null when nobody recorded it. */
  batch: number | null;
}

export interface ProcessMatrix {
  columns: ProcessMatrixColumn[];
  rows: ProcessMatrixRow[];
  /** Filter (`massa`, `espessura`, `lote`) -> processes left out for lack of data. */
  without_data: Record<string, number>;
}

export interface MaterialClass {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  description: string | null;
  /**
   * Materials filed **directly** here, so an empty branch reads as empty
   * instead of borrowing its children's contents. The subtree total is
   * `MaterialClassDetail.descendant_material_count``.
   */
  material_count: number;
}

/** One process with its attributes and their provenance — the datasheet (P0-4). */
export interface ProcessDetail extends Process {
  attributes: ProcessAttributeValue[];
  /** The process this one was duplicated from, while the reader can open it (D-320). */
  copied_from?: { name: string; slug: string } | null;
  /** The materials it applies to; sent only for the reader's own process. */
  materials?: { id: number; name: string }[];
}

/** One value of an own process as the form sends it (D-320); the server converts. */
export interface ProcessAttributeValueIn {
  attribute_slug: string;
  is_missing?: boolean;
  value?: number | null;
  value_min?: number | null;
  value_max?: number | null;
  value_typical?: number | null;
  unit?: string | null;
  labels?: string[];
  uncertainty?: number | null;
  measurement_condition?: string | null;
  notes?: string | null;
  source_label?: string | null;
  data_quality?: DataQuality;
}

export interface ProcessIn {
  name: string;
  class_id: number;
  description: string | null;
  values: ProcessAttributeValueIn[];
  material_ids?: number[];
}

export interface PropertyDefinition {
  id: number;
  name: string;
  slug: string;
  symbol: string | null;
  description: string | null;
  category: PropertyCategory;
  physical_dimension: string;
  canonical_unit: string;
  accepted_units: string[];
  /**
   * A unidade em que esta grandeza **se lê** (D-70). `null` quer dizer "lê-se
   * como está guardada", que é resposta e não configuração faltando.
   *
   * É por propriedade e não por dimensão porque o dado obriga: módulo,
   * escoamento e tração compartilham dimensão e se leem em GPa, MPa e MPa.
   */
  display_unit: string | null;
  is_interval: boolean;
  better_direction: BetterDirection;
  allows_log_scale: boolean;
  value_count: number;
  /**
   * A partir de que nível de profundidade (1–3) a grandeza aparece (D-127).
   * Sem declaração, 1 — visível em todos. É visão, nunca filtro de cálculo.
   */
  min_level?: number;
}

/** Um nível de profundidade (D-127). */
export interface DepthLevelOut {
  level: number;
  label: string;
  description: string;
}

/** Os perfis de profundidade L1/L2/L3 e o que cada grandeza/ferramenta declara. */
export interface DepthProfiles {
  default_level: number;
  undeclared_min_level: number;
  levels: DepthLevelOut[];
  property_min_level: Record<string, number>;
  tool_min_level: Record<string, number>;
}

// --- Write payloads (mirror the backend Pydantic input schemas) -----------

export interface PropertyValueIn {
  property_slug: string;
  kind: ValueKind;
  value?: number | null;
  value_min?: number | null;
  value_max?: number | null;
  value_typical?: number | null;
  unit?: string | null;
  uncertainty?: number | null;
  measurement_condition?: string | null;
  notes?: string | null;
  source_label?: string | null;
  data_quality: DataQuality;
}

export interface MaterialCreate {
  name: string;
  class_id: number;
  subclass?: string | null;
  description?: string | null;
  keywords: string[];
  is_demo: boolean;
  /**
   * P1-4. Declared, never inferred from who is typing: the same person adds to
   * the shared catalogue and keeps records of their own, and only they know
   * which one a given form was. Optional, and absent means the shared
   * catalogue — what every caller meant before My Records existed.
   */
  is_own_record?: boolean;
  values: PropertyValueIn[];
}

export interface MaterialUpdate {
  name?: string;
  class_id?: number;
  subclass?: string | null;
  description?: string | null;
  keywords?: string[];
  is_active?: boolean;
}

export interface MaterialClassIn {
  name: string;
  slug?: string | null;
  parent_id?: number | null;
  description?: string | null;
}

export interface PropertyDefinitionIn {
  name: string;
  slug?: string | null;
  symbol?: string | null;
  description?: string | null;
  category: PropertyCategory;
  physical_dimension: string;
  canonical_unit: string;
  accepted_units: string[];
  is_interval: boolean;
  better_direction: BetterDirection;
  allows_log_scale: boolean;
}

// --- Import wizard --------------------------------------------------------

export type ImportStatus =
  | "PENDENTE"
  | "VALIDADO"
  | "IMPORTADO"
  | "CANCELADO"
  | "REVERTIDO";

export type ColumnRole = "value" | "min" | "max" | "typical";

export interface ColumnMapping {
  column: string;
  property_slug: string;
  role: ColumnRole;
  unit?: string | null;
}

export interface ImportMapping {
  name_column: string;
  class_column?: string | null;
  default_class_id?: number | null;
  subclass_column?: string | null;
  description_column?: string | null;
  keywords_column?: string | null;
  source_label?: string | null;
  columns: ColumnMapping[];
}

export interface ColumnSuggestion {
  column: string;
  suggested_target: string | null;
  suggested_property_slug: string | null;
  suggested_role: ColumnRole;
  suggested_unit: string | null;
}

export interface UploadResult {
  job_id: number;
  filename: string;
  file_format: string;
  sheet_names: string[];
  sheet_name: string | null;
  headers: string[];
  sample_rows: (string | null)[][];
  row_count: number;
  suggestions: ColumnSuggestion[];
}

export interface RowIssue {
  column: string | null;
  message: string;
}

export interface RowReport {
  row_number: number;
  name: string | null;
  status: "ok" | "error" | "duplicate";
  issues: RowIssue[];
  warnings: string[];
  /** The file's own cells by header, for rows that did not pass; `null` is an empty cell. */
  cells?: Record<string, string | null>;
}

export interface ValidationReport {
  job_id: number;
  status: ImportStatus;
  row_count: number;
  valid_count: number;
  error_count: number;
  duplicate_count: number;
  rows: RowReport[];
}

export interface CommitResult {
  job_id: number;
  status: ImportStatus;
  imported_count: number;
  skipped_count: number;
}

export interface ImportJobOut {
  id: number;
  filename: string;
  file_format: string;
  sheet_name: string | null;
  status: ImportStatus;
  row_count: number;
  valid_count: number;
  error_count: number;
  duplicate_count: number;
  imported_count: number;
  created_at: string;
  committed_at: string | null;
}

export interface ImportTemplate {
  id: number;
  name: string;
  description: string | null;
  mapping: ImportMapping;
  created_at: string;
}

export interface ChartPoint {
  material_id: number;
  material_name: string;
  class_name: string;
  x: number;
  y: number;
}

export interface ChartData {
  x_property_slug: string;
  x_property_name: string;
  x_unit: string;
  y_property_slug: string;
  y_property_name: string;
  y_unit: string;
  points: ChartPoint[];
  excluded_material_ids: number[];
}

// --- Deterministic selection ----------------------------------------------

export type ConstraintOperator =
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "outside"
  | "exists"
  | "not_exists"
  | "in_class"
  | "not_in_class"
  | "text_contains"
  // P0-4: set membership over a discrete process attribute's closed vocabulary.
  // Never applicable to a material property — none of them is discrete — which
  // is why the editor offers these two only in a process study.
  | "has_any_label"
  | "has_no_label"
  // TM2-b (D-105): chemical composition, the condition in `text` in the search's
  // syntax ("Cr>=12"). `not_composition` is the guarantee side. Material studies
  // only.
  | "composition"
  | "not_composition"
  // D-126: "at least this level" over an ordinal material property; the level
  // travels as its label, alone, in `labels`. Material studies only.
  | "level_at_least";

export type Goal = "maximize" | "minimize";
export type CriterionDirection = "max" | "min";
export type NormalizationMethod = "minmax" | "vector";
// `normalization` stays meaningful only when method == "weighted_sum": TOPSIS
// and PROMETHEE each fix their own normalization internally (see
// apps/api/app/schemas/selection.py's RankingIn docstring).
export type MethodLiteral = "weighted_sum" | "topsis" | "promethee";
export type Combinator = "AND" | "OR";

export interface ConstraintIn {
  operator: ConstraintOperator;
  label?: string | null;
  property_slug?: string | null;
  value?: number | null;
  value_min?: number | null;
  value_max?: number | null;
  unit?: string | null;
  class_slugs?: string[];
  text?: string | null;
  /** The labels a `has_any_label` / `has_no_label` constraint names (P0-4). A
   * field of its own and not `class_slugs`: a class slug and an attribute label
   * are different namespaces. */
  labels?: string[];
}

/**
 * One node of a nested AND/OR constraint tree (M6) — mirrors the backend's
 * `ConstraintGroupIn` (`apps/api/app/schemas/selection.py`) field-for-field,
 * self-referencing via `groups`. Optional everywhere it plugs into
 * `RunRequest`/`StudyIn`: its absence (`root_group` undefined/null)
 * preserves the flat `constraints`/`combinator` shape those already had.
 */
export interface ConstraintGroupIn {
  operator: Combinator;
  constraints: ConstraintIn[];
  groups: ConstraintGroupIn[];
}

/**
 * A stage's kind: a constraint tree, a folder selection over the material
 * taxonomy, (P0-2) a selection over the process universe — the join's other
 * direction — or (P1-2) a region of one plane — or (D-232) a named list of
 * materials the universe is restricted to.
 */
export type StageKind = "limit" | "tree" | "process" | "material" | "chart" | "list";

/**
 * One axis of a chart stage (P1-2) — mirrors the backend's `ChartAxisIn`.
 *
 * Exactly one of `property_slug` and `expression`: the two are different
 * namespaces that happen to overlap (`densidade` is a valid expression as well
 * as a slug), so which one was meant cannot be inferred from the string. The
 * backend refuses both and neither.
 *
 * `min_value`/`max_value` are in **data coordinates and canonical units** — the
 * numbers read off an axis the chart already draws that way. There is no unit
 * field, unlike a constraint's threshold, which the reader types in a unit of
 * their choosing. Either may be null: a box open on one side is a real thing to
 * draw, and null is "no bound" where `0` would be one.
 */
export interface ChartAxisIn {
  property_slug?: string | null;
  expression?: string | null;
  min_value?: number | null;
  max_value?: number | null;
}

/**
 * The plane a chart stage selects on (P1-2) — mirrors `ChartStageIn`.
 *
 * The box and the index line may each be absent; a stage with neither still
 * selects, and means "must be plottable here". `index_expression` and
 * `index_level` come as a pair — a level with no index has nothing to be a
 * level of, and an index with no level is a line with no position.
 */
export interface ChartStageIn {
  x: ChartAxisIn;
  y: ChartAxisIn;
  index_expression?: string | null;
  index_goal?: Goal;
  index_level?: number | null;
}

/**
 * One stage of the selection pipeline (P0-1) — mirrors the backend's `StageIn`
 * (`apps/api/app/schemas/selection.py`).
 *
 * A stage is one kind of question. Sending a tree stage with constraints, or a
 * limit stage with class slugs, is **rejected** by the backend rather than
 * ignored, so do not populate both halves.
 */
export interface StageIn {
  kind: StageKind;
  label?: string | null;
  enabled: boolean;
  // kind === "limit"
  combinator?: Combinator;
  constraints?: ConstraintIn[];
  root_group?: ConstraintGroupIn | null;
  // kind === "tree"
  class_slugs?: string[];
  // kind === "process" (P0-2). Any-of: the stage keeps the materials some
  // selected process applies to. "This *and* that" is two stages.
  process_slugs?: string[];
  process_class_slugs?: string[];
  // kind === "material" (P0-3): folders of the material taxonomy, in a process
  // study. Folders only — a Material has no slug to name a leaf by.
  material_class_slugs?: string[];
  // kind === "chart" (P1-2): the plane, the box and the line.
  chart?: ChartStageIn | null;
  // kind === "list" (D-232): the materials the study is restricted to, at
  // most `MAX_LIST_MATERIALS` (mirrors `MAX_STAGE_MATERIAL_IDS` in the API).
  material_ids?: number[];
  /** Shared by every folder-selecting stage: a folder means what is under it. */
  include_descendants?: boolean;
  /** D-122: the author's note on this stage — plain text, never markup. */
  notes?: string | null;
}

/** A persisted stage, read back whole — `root_group` carries the real tree. */
export interface StageOut {
  position: number;
  kind: StageKind;
  label: string | null;
  enabled: boolean;
  root_group: ConstraintGroupIn | null;
  class_slugs: string[];
  process_slugs: string[];
  process_class_slugs: string[];
  material_class_slugs: string[];
  chart: ChartStageIn | null;
  /** kind === "list" (D-232); empty for the other kinds. */
  material_ids?: number[];
  include_descendants: boolean;
  /** D-122: null is "no note was written". */
  notes?: string | null;
}

/** What one stage of the pipeline did, in a run's result. */
export interface StageResult {
  position: number;
  kind: StageKind;
  label: string | null;
  enabled: boolean;
  /** What the stage admits on its own, over the whole catalogue. */
  passed: number;
  /** The running count after this stage — unchanged when it is disabled. */
  remaining: number;
  steps: FunnelStep[];
}

export interface IndexIn {
  name?: string | null;
  expression: string;
  goal: Goal;
}

export interface CriterionIn {
  key: string;
  label?: string | null;
  direction?: CriterionDirection | null;
  weight: number;
}

export interface RankingIn {
  normalization: NormalizationMethod;
  method: MethodLiteral;
  criteria: CriterionIn[];
  run_sensitivity?: boolean;
}

/** A pairwise comparison matrix (Saaty's 1-9 scale) to derive weights from. */
export interface AhpWeightsIn {
  criteria: string[];
  matrix: number[][];
}

export interface AhpWeightsOut {
  weights: Record<string, number>;
  lambda_max: number;
  consistency_index: number;
  consistency_ratio: number;
}

export interface RunRequest {
  universe?: SelectionUniverse;
  // M6: an explicit nested tree (`root_group`) overrides these two entirely
  // — see `ConstraintGroupIn`'s docstring. Kept optional so a caller that
  // builds a tree does not also have to invent a flat pair to satisfy the
  // type; the backend defaults both to `"AND"`/`[]` when omitted.
  combinator?: Combinator;
  constraints?: ConstraintIn[];
  root_group?: ConstraintGroupIn | null;
  // P0-1: an explicit pipeline overrides the three fields above entirely.
  // Sending it together with any of them is rejected by the backend.
  stages?: StageIn[] | null;
  index?: IndexIn | null;
  ranking?: RankingIn | null;
}

// --- Weight budget and top-N preview (D-87) ---------------------------------

/** A criterion row as the reader has it while typing — every field may still be empty. */
export interface WeightCriterionIn {
  key: string;
  label?: string | null;
  direction?: "max" | "min" | null;
  weight: number | null;
}

export interface WeightsPreviewRequest {
  universe: SelectionUniverse;
  stages: StageIn[] | null;
  index: IndexIn | null;
  method: MethodLiteral;
  normalization: NormalizationMethod;
  criteria: WeightCriterionIn[];
  top_n?: number;
}

export type WeightIssue =
  | "missing_key"
  | "missing_weight"
  | "zero"
  | "negative"
  | "duplicate_key"
  | "unknown_key"
  | "index_missing";

export interface WeightRow {
  position: number;
  key: string | null;
  weight: number | null;
  /** Fraction of the weighted average; null when the row has no usable weight (never 0). */
  share: number | null;
  share_percent: number | null;
  issue: WeightIssue | null;
}

export type WeightSuggestionKind =
  | "fill_blanks"
  | "spread_remaining"
  | "split_equally"
  | "scale_to_limit";

export interface WeightSuggestion {
  kind: WeightSuggestionKind;
  /** One weight per row, in row order, summing to exactly 1. */
  weights: number[];
}

export interface WeightBudget {
  limit: number;
  tolerance: number;
  total: number;
  remaining: number;
  excess: number;
  status: "empty" | "incomplete" | "complete" | "exceeds";
  rows: WeightRow[];
  suggestion: WeightSuggestion | null;
  can_run: boolean;
}

export interface PreviewCandidate {
  rank: number;
  record_id: number;
  name: string;
  class_name: string | null;
  score: number;
}

export interface WeightsPreview {
  budget: WeightBudget;
  method: string;
  top: PreviewCandidate[];
  initial_count: number;
  candidate_count: number;
  ranked_count: number;
  constraints_applied: boolean;
  renormalized: boolean;
  unavailable_reason: "no_criteria" | "no_candidates" | "all_excluded" | "pipeline_error" | null;
  unavailable_message: string | null;
}

export interface FunnelStep {
  label: string;
  operator: string;
  passed: number;
  remaining: number;
  /** Composition criteria only: candidates it could not decide for lack of data. */
  undetermined?: number | null;
  /** Minimum-level criteria only (D-126): candidates with no level recorded —
   * absent or "sem dado". They never pass, and are not the worst level. */
  without_level?: number | null;
}

/**
 * One surviving record of the pipeline.
 *
 * `record_id`, not `material_id`, since P0-3: in a process study this row *is*
 * a process. A field named for one universe while carrying the other's id is
 * the same class of lie the funnel's `in_tree` was. The ranking types below
 * keep their material-specific names on purpose — a process study cannot rank
 * yet, so they provably never describe a process.
 */
export interface Candidate {
  record_id: number;
  name: string;
  class_name: string;
  index_value: number | null;
  score: number | null;
  rank: number | null;
}

/** Which universe a study returns (P0-3). */
export type SelectionUniverse = "material" | "process";

export interface IndexValue {
  /**
   * `record_id`, not `material_id`, since P0-4: a process study can be ranked and
   * indexed now, so this is a process's id there. Named after materials it would
   * invite a reader to resolve it against them — the mistake `Candidate.record_id`
   * was renamed to prevent in P0-3.
   */
  record_id: number;
  name: string;
  class_name: string;
  value: number | null;
  undefined_reason: string | null;
}

export interface IndexResult {
  name: string | null;
  expression: string;
  goal: string;
  dimension: string;
  variables: string[];
  /** D-269: the slugs of the properties the index uses — the axes of its map. */
  property_slugs?: string[];
  values: IndexValue[];
  defined_count: number;
  undefined_count: number;
}

export interface Contribution {
  key: string;
  label: string;
  raw: number;
  normalized: number;
  weight: number;
  contribution: number;
}

export interface RankedMaterial {
  /** The ranked record's id — a material's or a process's. See `IndexValue`. */
  record_id: number;
  name: string;
  score: number;
  rank: number;
  contributions: Contribution[];
}

export interface ExcludedMaterial {
  record_id: number;
  name: string;
  /** Stable identifiers. Show `missing_labels` to a person. */
  missing_keys: string[];
  missing_labels: string[];
}

export interface SensitivityScenario {
  description: string;
  weights: Record<string, number>;
  top_record_id: number | null;
  top_record_name: string | null;
  changed: boolean;
}

export interface RankingResult {
  normalization: string;
  method: string;
  criteria: string[];
  ranked: RankedMaterial[];
  excluded: ExcludedMaterial[];
  sensitivity: SensitivityScenario[];
}

export interface RunResult {
  universe: SelectionUniverse;
  initial_count: number;
  combinator: string;
  final_count: number;
  funnel: FunnelStep[];
  candidates: Candidate[];
  /** P0-1: the pipeline, stage by stage. One entry for a single-stage study. */
  stages: StageResult[];
  index: IndexResult | null;
  ranking: RankingResult | null;
  /** Quem venceu, escolhido no backend (D-85, ADR 0004). */
  winner: RunWinner;
  /**
   * D-240: cada registro que o pipeline tirou, com o passo que o tirou —
   * `reason` é o rótulo da linha do funil, escrito igual. `missing_data`
   * diz que caiu por não ter o dado, nunca por estar fora do limite.
   */
  eliminated?: EliminatedRecord[];
  /** D-265: a resposta usa dado de demonstração (material ou fonte); a tela mostra o selo. */
  /** D-309: cristais calculados por DFT que ficaram de fora. */
  computed_left_out?: number;
  includes_demo?: boolean;
}

export interface EliminatedRecord {
  record_id: number;
  name: string;
  class_name: string;
  stage_position: number;
  reason: string;
  missing_data: boolean;
}

/**
 * O vencedor de uma rodada, lido dos números que o motor já produziu: `ranked`
 * nomeia as linhas de posição 1 (empate é empate), `index` o melhor valor
 * definido do índice, `none` ninguém e diz por quê em `reason`.
 */
export interface RunWinner {
  kind: "ranked" | "index" | "none";
  names: string[];
  reason: "no_candidates" | "no_objective" | "no_defined_index" | null;
  score: number | null;
  method: string | null;
  contributions: Contribution[];
  index_value: number | null;
  value: number | null;
  maximize: boolean | null;
}

// --- D-210: live funnel, ready-made studies and run comparison --------------

/** The funnel's counts while the limits are edited — no candidate list (D-210). */
export interface FunnelPreview {
  universe: SelectionUniverse;
  initial_count: number;
  combinator: string;
  final_count: number;
  funnel: FunnelStep[];
  stages: StageResult[];
  /** D-309: cristais calculados por DFT que ficaram de fora. */
  computed_left_out?: number;
}

/** What `POST /selection/funnel` accepts: the constraints of a run, nothing else. */
export interface FunnelPreviewRequest {
  universe?: SelectionUniverse;
  stages?: StageIn[] | null;
}

/**
 * A classic formulation applied in one click (D-210): words and an index, no
 * material number. `available` is false when the catalogue lacks a property
 * the index reads, and `missing_properties` names it.
 */
export interface StudyTemplate {
  slug: string;
  name: string;
  summary: string;
  function_text: string;
  objective_text: string;
  design_constraint: string;
  free_variables: string[];
  universe: SelectionUniverse;
  stages: StageIn[];
  index: IndexIn;
  index_slug: string | null;
  criteria: CriterionIn[];
  reference: string;
  available: boolean;
  missing_properties: string[];
}

export interface RunEntryIn {
  record_id: number;
  name: string;
  rank: number | null;
}

export interface RunDiffRequest {
  before: RunEntryIn[];
  after: RunEntryIn[];
}

export type RunDiffChange = "up" | "down" | "same" | "entered" | "left" | "unranked";

export interface RunDiffRow {
  record_id: number;
  name: string;
  rank_before: number | null;
  rank_after: number | null;
  change: RunDiffChange;
  /** Positions climbed (positive) or dropped (negative); null without two ranks. */
  positions: number | null;
}

export interface RunDiff {
  rows: RunDiffRow[];
  entered: number;
  left: number;
  moved: number;
  unchanged: number;
  winners_before: string[];
  winners_after: string[];
  winner_changed: boolean;
}

/** D-245: one run of a saved study, kept in its history on purpose. */
export interface SavedRun {
  id: number;
  study_id: number;
  /** The reader's name for this version; null names it by its date. */
  label: string | null;
  universe: SelectionUniverse;
  initial_count: number;
  final_count: number;
  winner_names: string[];
  created_at: string;
}

/** One candidate of a kept run, with the numbers the engine gave it then. */
export interface SavedRunEntry {
  record_id: number;
  name: string;
  class_name: string;
  rank: number | null;
  score: number | null;
  index_value: number | null;
}

/**
 * D-250: the last kept run of a material study, for the Comparar's shortcut.
 * `top` is in the run's own rank order, only records still in the catalogue;
 * `gone` counts the run's candidates that no longer are.
 */
export interface LatestRun {
  study_id: number;
  study_name: string;
  run: SavedRun;
  top: SavedRunEntry[];
  gone: number;
}

export interface SavedRunCreated {
  run: SavedRun;
  result: RunResult;
}

export interface PerformanceIndex {
  id: number;
  name: string;
  slug: string;
  expression: string;
  goal: Goal;
  description: string | null;
  assumptions: Record<string, string> | null;
  dimension: string | null;
  is_demo: boolean;
}

export interface StudySummary {
  universe: SelectionUniverse;
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  constraint_count: number;
  criterion_count: number;
  stage_count: number;
  /** D-122: the study or one of its stages carries a note. */
  has_notes?: boolean;
  /** FL-c (D-240): the study's own note, edited in place from "Meus estudos". */
  notes?: string | null;
}

export interface StudyDetail {
  universe: SelectionUniverse;
  id: number;
  name: string;
  description: string | null;
  function_text: string | null;
  objective_text: string | null;
  free_variables: string[];
  combinator: Combinator;
  constraints: ConstraintIn[];
  root_group?: ConstraintGroupIn | null;
  /** P0-1: the study's real structure. `constraints` above stays the flat list. */
  stages: StageOut[];
  index: IndexIn | null;
  normalization: NormalizationMethod;
  method: MethodLiteral;
  criteria: CriterionIn[];
  /** D-122: the study's own note — plain text. */
  notes?: string | null;
  created_at: string;
}

export interface StudyIn {
  universe?: SelectionUniverse;
  name: string;
  description?: string | null;
  function_text?: string | null;
  objective_text?: string | null;
  free_variables: string[];
  // M6: see RunRequest.root_group — same override/optionality rule.
  combinator?: Combinator;
  constraints?: ConstraintIn[];
  root_group?: ConstraintGroupIn | null;
  // P0-1: see RunRequest.stages — same override/exclusivity rule.
  stages?: StageIn[] | null;
  index?: IndexIn | null;
  normalization: NormalizationMethod;
  method: MethodLiteral;
  criteria: CriterionIn[];
  notes?: string | null;
}

// --- Visualisation: property maps and comparison (Fase 5) ------------------
// Every number below is computed by the backend in canonical units — including
// the index-line slope and endpoints. The client only draws what it receives.

export type ChartScale = "linear" | "log";

/** A pair of data coordinates, as returned by the API (`[x, y]`). */
export type CoordinatePair = number[];

/** A Chart Stage region: one optional limit per side, in data coordinates.
 *  `null` is "no limit on this side", never `0` (D-60). */
export interface MapBox {
  x_min: number | null;
  x_max: number | null;
  y_min: number | null;
  y_max: number | null;
}

/** Convert a region between the map's reading units and canonical units (D-81).
 *  `x`/`y` name the property on each axis; `null` is an index axis. */
export interface MapBoxRequest {
  universe?: "material" | "process";
  x: string | null;
  y: string | null;
  box: MapBox;
  to: "canonical" | "display";
}

export interface MapBoxOut {
  box: MapBox;
  x_unit: string | null;
  y_unit: string | null;
}

export interface PropertyMapRequest {
  universe?: SelectionUniverse;
  /** Exactly one of `x`/`x_index` must be set — same for `y`/`y_index`. */
  x?: string | null;
  y?: string | null;
  x_index?: IndexIn | null;
  y_index?: IndexIn | null;
  scale: ChartScale;
  envelope_shape?: "hull" | "ellipse";
  /** D-309: traz os cristais calculados por DFT. */
  include_computed?: boolean;
  class_slugs?: string[];
  material_ids?: number[] | null;
  process_ids?: number[] | null;
  highlight_material_ids?: number[];
  highlight_process_ids?: number[];
  include_envelopes?: boolean;
  /** Incompatible with `x_index`/`y_index`: only two property axes can carry a third, overlaid index. */
  index?: IndexIn | null;
  index_levels?: number[];
  index_level_material_ids?: number[];
  index_level_process_ids?: number[];
}

export interface MapAxis {
  is_index: boolean;
  /** Set only when `is_index` is false. */
  property_slug: string | null;
  property_name: string;
  /** Set only when `is_index` is true. */
  expression: string | null;
  symbol: string | null;
  unit: string;
  category: PropertyCategory | null;
  better_direction: BetterDirection;
  allows_log_scale: boolean;
  min_value: number | null;
  max_value: number | null;
}

export interface MapPoint {
  material_id: number;
  record_id?: number;
  material_name: string;
  class_name: string;
  class_slug: string;
  is_demo: boolean;
  x: number;
  y: number;
  /** Interval bounds, already converted to the axis' canonical unit. */
  x_min: number | null;
  x_max: number | null;
  y_min: number | null;
  y_max: number | null;
  /** Converted as a difference, so ±5 °C stays ±5 K. */
  x_uncertainty: number | null;
  y_uncertainty: number | null;
  x_is_interval: boolean;
  y_is_interval: boolean;
  /** Null exactly when that axis is an index: a computed index has no single
   * provenance of its own to badge. */
  x_quality: DataQuality | null;
  y_quality: DataQuality | null;
  index_value: number | null;
  index_undefined_reason: string | null;
}

export interface ClassEnvelope {
  class_slug: string;
  class_name: string;
  point_count: number;
  /** Convex hull vertices; 1 or 2 entries in degenerate cases. */
  polygon: CoordinatePair[];
}

export interface ExcludedPoint {
  material_id: number;
  record_id?: number;
  name: string;
  reason: string;
}

export interface IndexLevel {
  value: number;
  material_id: number | null;
  material_name: string | null;
  points: CoordinatePair[];
  superior_material_ids: number[];
}

export interface IndexOverlay {
  name: string | null;
  expression: string;
  goal: string;
  dimension: string;
  /** False when the index has no straight-line contour on these two axes. */
  available: boolean;
  unavailable_reason: string | null;
  orientation: "oblique" | "vertical" | null;
  slope: number | null;
  levels: IndexLevel[];
  defined_count: number;
  undefined_count: number;
}

export interface PropertyMap {
  scale: ChartScale;
  x_axis: MapAxis;
  y_axis: MapAxis;
  points: MapPoint[];
  envelopes: ClassEnvelope[];
  envelopes_alt: ClassEnvelope[];
  excluded: ExcludedPoint[];
  index: IndexOverlay | null;
  considered_count: number;
  plotted_count: number;
  /** D-309: cristais calculados por DFT que ficaram de fora. */
  computed_left_out?: number;
  notes: string[];
  /** Onde se desenham as laterais abertas da caixa de seleção, por escala (ADR 0004). */
  open_bounds?: OpenBounds | null;
  /** D-265: a resposta usa dado de demonstração (material ou fonte); a tela mostra o selo. */
  includes_demo?: boolean;
}

/** Move one iso-index line over a material map (D-211). Exactly one of
 *  `level`/`through`, or neither (the line starts at the median material). */
export interface IndexLineRequest {
  x: string;
  y: string;
  scale?: ChartScale;
  class_slugs?: string[];
  material_ids?: number[] | null;
  include_computed?: boolean;
  index: IndexIn;
  level?: number | null;
  /** A map point in the map's reading units (D-70). */
  through?: { x: number; y: number } | null;
}

/** The moved line (reading units) and the materials on each side of it. */
export interface IndexLineOut {
  available: boolean;
  unavailable_reason: string | null;
  value: number | null;
  dimension: string;
  orientation: "oblique" | "vertical" | null;
  slope: number | null;
  points: CoordinatePair[];
  /** The middle of the segment in the map's scale: where the drag handle sits. */
  handle: CoordinatePair | null;
  better_ids: number[];
  worse_ids: number[];
  undefined_ids: number[];
  /** The levels the slider offers (backend-computed, ADR 0004). */
  steps: number[];
  step_index: number | null;
  /** D-269: the side of the line that holds the best materials, from the server. */
  better_side?: "above" | "below" | "right" | "left" | null;
  /** D-269: the same answer, written for the reader. */
  better_side_label?: string | null;
  /** D-292: the "melhor para cá" arrow, [tail, head] in the map's scale, from the server. */
  better_arrow?: CoordinatePair[] | null;
}

/** A classic Ashby chart: axes, scale and index — no material number (D-211). */
export interface MapPreset {
  slug: string;
  name: string;
  description: string;
  x: string;
  y: string;
  x_name: string | null;
  y_name: string | null;
  scale: ChartScale;
  index: {
    name: string;
    expression: string;
    goal: Goal;
    /** A catalogued index with the same expression, when one exists. */
    slug: string | null;
  } | null;
  available: boolean;
  missing_properties: string[];
}

export interface OpenSides {
  x: [number, number];
  y: [number, number];
}

export interface OpenBounds {
  linear: OpenSides;
  log: OpenSides;
}

export interface ComparisonRequest {
  material_ids: number[];
  property_slugs: string[];
  normalization: NormalizationMethod;
  /**
   * P2: the record everything else is measured against. A parameter of the
   * question, never server state — "compared against X" is something a reader
   * asks, so it travels in the request and in the shareable URL. It must be one
   * of `material_ids`: a reference outside the table would make every
   * percentage uncheckable.
   */
  reference_id?: number | null;
  /** D-128: flag properties whose values differ by more than this many percent. */
  highlight_threshold_pct?: number | null;
  /** D-128: ratios/indices evaluated by the backend, shown in their own section. */
  computed?: { name?: string | null; expression: string; goal?: Goal }[];
}

/** D-128: why a property's spread is, or is not, a number. */
export type SpreadState =
  | "calculada"
  | "escala_sem_zero"
  | "valores_insuficientes"
  | "base_zero";

/**
 * Why a percentage difference is, or is not, a number (P2).
 *
 * Six states rather than a nullable float, because every absence here has a
 * different reason and the reader needs the one that applies: a blank where the
 * reference has no value and a blank where the unit has no true zero look
 * identical and mean nothing alike (D-24).
 */
export type DifferenceState =
  | "calculada"
  | "referencia"
  | "sem_referencia"
  | "valor_ausente"
  | "referencia_ausente"
  | "referencia_zero"
  | "escala_sem_zero";

export interface CompareAxis {
  property_slug: string;
  property_name: string;
  symbol: string | null;
  unit: string;
  category: PropertyCategory;
  better_direction: BetterDirection;
  allows_log_scale: boolean;
  min_value: number | null;
  max_value: number | null;
  present_count: number;
  missing_material_ids: number[];
  /** D-128: (max - min) / largest magnitude, in percent; canonical units. */
  spread_pct?: number | null;
  spread_state?: SpreadState;
  /** Null without a threshold or without a spread to compare. */
  exceeds_threshold?: boolean | null;
  /** D-214: who holds the best value by the property's own direction; empty when none can be named. */
  best_material_ids?: number[];
  /** D-214: two or more values, all the same. */
  all_equal?: boolean;
}

export interface CompareCell {
  property_slug: string;
  is_missing: boolean;
  value: number | null;
  /** Null whenever the value is missing — a gap, never a zero. */
  normalized: number | null;
  value_min: number | null;
  value_max: number | null;
  original_value: number | null;
  original_unit: string | null;
  conversion_method: string | null;
  uncertainty: number | null;
  data_quality: DataQuality | null;
  source_label: string | null;
  measurement_condition: string | null;
  /**
   * P2. Null whenever `difference_state` is anything but "calculada".
   *
   * **Sempre canônica, nunca na unidade de leitura** (D-70): uma razão só
   * significa algo em escala de razão, e trocar a unidade de leitura não move
   * esta coluna.
   */
  difference_pct: number | null;
  difference_state: DifferenceState;
  /** D-128: |difference_pct| above the threshold; null without either. */
  exceeds_threshold?: boolean | null;
  /** A mesma medida, lida na unidade do leitor (D-70). */
  display_unit: string | null;
  display_value: number | null;
  display_min: number | null;
  display_max: number | null;
  display_uncertainty: number | null;
}

export interface CompareMaterial {
  material_id: number;
  name: string;
  class_name: string;
  class_slug: string;
  is_demo: boolean;
  cells: CompareCell[];
  complete: boolean;
}

export interface ComputedValue {
  material_id: number;
  value: number | null;
  undefined_reason: string | null;
}

/** D-128: one ratio/index over the compared materials, in canonical units. */
export interface ComputedColumn {
  name: string;
  expression: string;
  goal: string;
  dimension: string;
  variables: string[];
  values: ComputedValue[];
  defined_count: number;
  undefined_count: number;
  /**
   * (max - min) / largest magnitude, in percent, over the defined values, and
   * only when the index keeps a true zero; otherwise `null` with the reason in
   * `spread_state` (D-24, D-128).
   */
  spread_pct?: number | null;
  spread_state?: SpreadState;
  /** `null` without a threshold or without a spread to compare. */
  exceeds_threshold?: boolean | null;
}

export interface Comparison {
  normalization: string;
  properties: CompareAxis[];
  materials: CompareMaterial[];
  threshold_pct?: number | null;
  computed?: ComputedColumn[];
  notes: string[];
}

// --- Optional AI layer (Fase 6) --------------------------------------------
// Everything below is a *proposal*. The API never applies any of it, and no
// numeric property value ever appears here — see app/ai/guardrails.py.

/** D-228: one capability of the AI layer, configured on this server or not. */
export type AICapabilityKey = "texto" | "json_estrito" | "embeddings" | "busca_web";

export interface AICapability {
  key: AICapabilityKey;
  label: string;
  configured: boolean;
  /** PT-BR: what is configured, or what to set. */
  detail: string;
}

export interface AIStatus {
  enabled: boolean;
  provider: string;
  simulated: boolean;
  disclaimer: string;
  /**
   * D-228 — always sent by the API; optional here only so an older answer
   * (or a test double) still type-checks. The host only, never the key.
   */
  model?: string;
  host?: string;
  /** "schema", "object" or "prompt" — how the JSON shape is asked for. */
  json_mode?: string;
  embedding_model?: string;
  capabilities?: AICapability[];
  /** D-266: whether the conversation bubble answers here (`AGENT_ENABLED`). */
  agent_enabled?: boolean;
  /** D-266: one example question per ready-made formulation. */
  agent_examples?: { text: string; template: string }[];
  /** D-266: the ready-made adjustment buttons under a plan. */
  agent_adjustments?: { id: AgentAdjustmentId; label: string }[];
}

/** D-228: one live check of `POST /api/ai/diagnostico`. */
export interface AIDiagnosticCheck {
  key: "json" | "embeddings" | "busca_web";
  label: string;
  status: "ok" | "erro" | "nao_configurado";
  latency_ms: number | null;
  /** PT-BR, including the free-quota notice when Google answered 429. */
  message: string;
}

export interface AIDiagnostico {
  ok: boolean;
  provider: string;
  simulated: boolean;
  model: string;
  host: string;
  checked_at: string;
  checks: AIDiagnosticCheck[];
  /** Diagnoses this person may still run this hour. */
  remaining: number;
}

/** D-228: the tools that ask `POST /api/ai/suggest` for next steps. */
export type SuggestTool =
  | "mapas"
  | "comparar"
  | "catalogo"
  | "ficha"
  | "processos"
  | "glossario"
  | "sintetizar"
  | "painel"
  | "registros"
  | "importar"
  | "dimensionar"
  | "custo"
  | "eco"
  | "baterias"
  | "admin_classes"
  | "admin_propriedades";

/**
 * One typed action a suggestion proposes. Never applied by the API: the
 * screen shows it as a button (`label`, written by the server) and applies it
 * on the person's click. Every name in it was checked to exist; a `set_param`
 * value comes from the context or a scenario, never from the model (D-224).
 */
export type SuggestAction =
  | { type: "set_axes"; label: string; x: string; y: string }
  | { type: "apply_preset"; label: string; id: string }
  | { type: "set_index"; label: string; slug: string }
  | { type: "add_filter"; label: string; field: string; value: string }
  | { type: "sort"; label: string; prop: string; dir: "asc" | "desc" }
  | { type: "search"; label: string; q: string }
  | { type: "open_route"; label: string; path: string }
  | { type: "compare"; label: string; ids: number[] }
  | {
      type: "set_param";
      label: string;
      name: string;
      value: number | string;
      /**
       * Where the value comes from (D-224, D-234): `contexto` is a figure the screen
       * or a curated scenario holds; `sugestao_ia` is a number the model chose inside
       * the range the calculator accepts — "Sugestão da IA, revise", applied only
       * after the person confirms. Absent means `contexto`.
       */
      origin?: "contexto" | "sugestao_ia";
    }
  | { type: "map_column"; label: string; col: string; prop: string }
  | { type: "fill_text"; label: string; field: string; text: string };

export type SuggestActionType = SuggestAction["type"];

export interface Suggestion {
  title: string;
  body: string;
  actions: SuggestAction[];
}

export interface SuggestRequest {
  tool: SuggestTool;
  /** What the screen shows: ids, slugs, parameters — never computed values. */
  context: Record<string, unknown>;
}

export interface SuggestionsOut {
  tool: SuggestTool;
  summary: string;
  suggestions: Suggestion[];
  /** What the guardrails removed, and why (PT-BR). */
  rejected: string[];
  /** True when the cards come from the tool's local rules (`notice` says why). */
  degraded: boolean;
  /** True when answered from the 10-minute cache: no quota spent. */
  cached: boolean;
  notice: string | null;
  provider: string;
  simulated: boolean;
  disclaimer: string;
}

export interface CitedSource {
  document_title: string;
  page_start: number | null;
  page_end: number | null;
}

export interface Explanation {
  study_id: number;
  study_name: string;
  summary: string;
  paragraphs: string[];
  caveats: string[];
  sources: CitedSource[];
  /** D-252: the reference passages were picked by words alone (embeddings did not answer). */
  retrieval_degraded?: boolean;
  provider: string;
  simulated: boolean;
  disclaimer: string;
}

// --- Project assistant (D-224) ---------------------------------------------
// `POST /ai/plan` turns a plain request ("quero fazer uma roupa de esqui") into
// a checked, executed proposal; `POST /ai/plan/run` runs it again with the
// person's choices. Every limit says where its number came from (`origin`):
// "usuario" (the person's text), "cenario:<id>" (the curated table, with
// `source`), "sugestao_ia" (shown as "Sugestão da IA, revise", never run until
// `confirmed`) or "indice" (the ranking reads the property; no number).

export type PlanMode = "project" | "single";
export type PlanOperator = "gt" | "gte" | "lt" | "lte" | "between" | "exists" | "level_at_least";
export type PlanOrigin = "usuario" | "sugestao_ia" | "indice" | `cenario:${string}`;

export interface PlanRequest {
  text: string;
  mode?: PlanMode;
}

export interface PlanScenario {
  id: string;
  name: string;
  source: string;
}

export interface PlanConstraint {
  property: string;
  property_name: string;
  operator: PlanOperator;
  value: number | null;
  value_min: number | null;
  value_max: number | null;
  unit: string | null;
  level: string | null;
  origin: PlanOrigin;
  source: string;
  note: string;
  label: string;
  /** Whether the automatic run used it; an AI suggestion never is. */
  applied: boolean;
  needs_confirmation: boolean;
  /** The same limit in the shape every selection endpoint accepts. */
  constraint: ConstraintIn;
}

export interface PlanCriterion {
  property: string;
  property_name: string;
  direction: "max" | "min";
  origin: string;
}

export interface PlanIndex {
  slug: string;
  name: string;
  expression: string;
  goal: Goal;
}

export interface PlanMaterial {
  record_id: number;
  name: string;
  class_name: string;
  rank: number | null;
  index_value: number | null;
  score: number | null;
  reason: string;
}

export interface PlanRun {
  initial_count: number;
  final_count: number;
  funnel: { label: string; remaining: number }[];
  materials: PlanMaterial[];
  message: string | null;
  error: string | null;
  /** D-265: a resposta usa dado de demonstração (material ou fonte); a tela mostra o selo. */
  includes_demo?: boolean;
}

export interface PlanComponent {
  key: string;
  name: string;
  role: string;
  function_text: string;
  objective_text: string;
  index: PlanIndex | null;
  criteria: PlanCriterion[];
  constraints: PlanConstraint[];
  scenarios: string[];
  /** D-266: classes the run was restricted to; empty is every class. */
  class_slugs?: string[];
  rejected: string[];
  result: PlanRun | null;
  /** Ready for `POST /selection/studies` or the wizard: applied limits only. */
  study: StudyIn;
}

export interface ProjectPlan {
  text: string;
  mode: PlanMode;
  summary: string;
  assumptions: string[];
  open_questions: string[];
  scenarios_used: PlanScenario[];
  components: PlanComponent[];
  rejected: string[];
  /** The local rules answered because the model did not (see `notice`). */
  degraded: boolean;
  /** The model's plan for the same text was reused; no quota spent. */
  cached: boolean;
  notice: string | null;
  /** D-252: the reference passages the model read were picked by words alone this time. */
  retrieval_degraded?: boolean;
  provider: string;
  simulated: boolean;
  disclaimer: string;
}

export interface PlanConstraintIn {
  property: string;
  operator: PlanOperator;
  value?: number | null;
  value_min?: number | null;
  value_max?: number | null;
  unit?: string | null;
  level?: string | null;
  origin: PlanOrigin;
  /** An AI suggestion runs only when true. */
  confirmed?: boolean;
  note?: string;
}

export interface PlanComponentRunIn {
  key?: string | null;
  name: string;
  role?: string;
  function_text?: string;
  objective_text?: string;
  index_slug?: string | null;
  criteria?: { property: string; direction: "max" | "min" }[];
  constraints?: PlanConstraintIn[];
  /** D-266: restrict the run to these material classes (folders). */
  class_slugs?: string[];
}

export interface PlanRunRequest {
  components: PlanComponentRunIn[];
}

export interface PlanRunResponse {
  components: PlanComponent[];
}

// --- Dashboard ---------------------------------------------------------
//
// The panel's vocabulary is three-valued where `DataQuality` above is not:
// a (material, property) slot is filled, declared missing, or never recorded.
// `QualityBucket` carries the last two states that `DataQuality` alone cannot
// name — see apps/api/app/schemas/dashboard.py for why they stay apart.

export type QualityBucket = DataQuality | "AUSENTE" | "NAO_REGISTRADO";

export interface Coverage {
  filled: number;
  declared_missing: number;
  not_recorded: number;
  slots: number;
  /** `null`, never `0`: an empty set of slots has no percentage to report. */
  filled_pct: number | null;
}

export interface ClassCoverage {
  slug: string;
  name: string;
  materials: number;
  coverage: Coverage;
}

export interface PropertyCoverage {
  slug: string;
  name: string;
  category: PropertyCategory;
  canonical_unit: string | null;
  coverage: Coverage;
}

export interface QualitySlice {
  bucket: QualityBucket;
  count: number;
  share_pct: number | null;
}

export interface DashboardOverview {
  materials: number;
  demo_materials: number;
  /** D-309: cristais calculados por DFT que ficaram de fora. */
  computed_left_out?: number;
  classes: number;
  properties: number;
  coverage: Coverage;
  by_quality: QualitySlice[];
  by_class: ClassCoverage[];
  by_property: PropertyCoverage[];
  gaps: PropertyCoverage[];
  /** Os filtros com que o panorama foi calculado (D-193). */
  filters?: DashboardFiltersOut | null;
}

/** The five numbers of a box are computed in the backend (ADR 0004); the
 *  browser never receives the sample to quantile itself. */
export interface DistributionBox {
  class_slug: string;
  class_name: string;
  count: number;
  minimum: number;
  q1: number;
  median: number;
  q3: number;
  maximum: number;
}

export interface PropertyDistribution {
  property_slug: string;
  property_name: string;
  category: PropertyCategory;
  canonical_unit: string | null;
  /**
   * A unidade em que os números das caixas estão (D-70). O rótulo do eixo tem
   * de nomear esta, não a canônica.
   */
  display_unit: string | null;
  allows_log_scale: boolean;
  boxes: DistributionBox[];
  /** Domínio dos eixos, calculado no servidor (ADR 0004); nulo sem caixas. */
  domain?: BoxDomain | null;
  classes_without_data: string[];
}

/** `log` é nulo quando o menor valor não é positivo: a figura fica linear. */
export interface BoxDomain {
  linear: [number, number];
  log: [number, number] | null;
}

// --- Painel rico (D-193) ------------------------------------------------------
//
// Every number and every rectangle below is computed in the backend
// (`dashboard_service.py`, ADR 0004). The client draws and formats only.

export type DashboardDemoFilter = "todos" | "demo" | "reais";

/** The panel's four global filters, as the URL and the API name them. */
export interface DashboardFilters {
  classe?: string | null;
  /** D-250: several subclasses at once, read as "any of them"; empty = all. */
  subclasses?: readonly string[];
  nivel?: 1 | 2 | 3;
  demo?: DashboardDemoFilter;
}

export interface DashboardFiltersOut {
  class_slug: string | null;
  /** D-250: every subclass the view names; empty = all. */
  subclasses: string[];
  level: number;
  demo: DashboardDemoFilter;
  materials: number;
}

export interface TreemapCell {
  key: string;
  /** 0 = classe, 1 = subclasse. */
  depth: 0 | 1;
  class_slug: string;
  class_name: string;
  /** `null` at depth 1 = materiais sem subclasse. */
  subclass: string | null;
  count: number;
  share_pct: number | null;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface DashboardComposition {
  filters: DashboardFiltersOut;
  width: number;
  height: number;
  cells: TreemapCell[];
}

export interface ProcessFamilyUse {
  slug: string;
  name: string;
  root_slug: string;
  root_name: string;
  processes: number;
  materials: number;
}

export interface ProcessUse {
  slug: string;
  name: string;
  family_slug: string;
  family_name: string;
  materials: number;
  share_pct: number | null;
}

export interface ProcessClassUse {
  class_slug: string;
  class_name: string;
  materials: number;
  processes: number;
}

export interface DashboardProcesses {
  filters: DashboardFiltersOut;
  processes: number;
  families: ProcessFamilyUse[];
  by_process: ProcessUse[];
  by_material_class: ProcessClassUse[];
  materials_with_process: number;
  materials_without_process: number;
}

export interface SourceQuality {
  key: string;
  /** `null` = valores sem fonte. */
  label: string | null;
  is_demo: boolean;
  license_label: string | null;
  materials: number;
  values: number;
  medido: number;
  importado: number;
  /** D-302. Absent when the API in service predates it: read as none. */
  calculado?: number;
  estimado: number;
  declared_missing: number;
  share_pct: number | null;
}

export interface DashboardSources {
  filters: DashboardFiltersOut;
  values: number;
  sources: SourceQuality[];
}

export interface HistogramBin {
  lower: number;
  upper: number;
  count: number;
}

export interface DashboardPropertyStats {
  filters: DashboardFiltersOut;
  property_slug: string;
  property_name: string;
  symbol_latex: string | null;
  category: PropertyCategory;
  display_unit: string | null;
  better_direction: string;
  allows_log_scale: boolean;
  log_bins: boolean;
  count: number;
  declared_missing: number;
  not_recorded: number;
  coverage_pct: number | null;
  /** Nulos quando `count` é 0 — não há mínimo de nada (D-24). */
  minimum: number | null;
  q1: number | null;
  median: number | null;
  q3: number | null;
  maximum: number | null;
  mean: number | null;
  bins: HistogramBin[];
}

export interface DashboardRankedMaterial {
  rank: number;
  material_id: number;
  name: string;
  class_slug: string;
  class_name: string;
  subclass: string | null;
  is_demo: boolean;
  value: number;
}

export interface DashboardTop {
  filters: DashboardFiltersOut;
  kind: "property" | "index";
  slug: string;
  label: string;
  expression: string | null;
  unit: string | null;
  order: "melhor" | "pior";
  direction: "maior" | "menor";
  ranked: number;
  without_value: number;
  items: DashboardRankedMaterial[];
}

export interface CorrelationProperty {
  slug: string;
  name: string;
  symbol_latex: string | null;
  count: number;
}

export interface CorrelationCell {
  x: string;
  y: string;
  /** ρ de Spearman; `null` com poucos pares ou sem variância — nunca 0. */
  rho: number | null;
  pairs: number;
}

export interface DashboardCorrelation {
  filters: DashboardFiltersOut;
  method: "spearman";
  min_pairs: number;
  properties: CorrelationProperty[];
  cells: CorrelationCell[];
}

/** D-250: one class's matrix in the small multiples. */
export interface CorrelationClassPanel {
  class_slug: string;
  class_name: string;
  materials: number;
  /** Materials of this class carrying a number, per property slug. */
  counts: Record<string, number>;
  cells: CorrelationCell[];
}

export interface DashboardCorrelationByClass {
  filters: DashboardFiltersOut;
  method: "spearman";
  min_pairs: number;
  properties: CorrelationProperty[];
  panels: CorrelationClassPanel[];
  /** Classes past the panel limit, counted rather than dropped. */
  omitted_classes: number;
}

/** D-250: what a catalogue release brought (or, as `change`, the difference). */
export interface ReleaseCounts {
  materials: number;
  classes: number;
  properties: number;
  values_filled: number;
  values_declared_missing: number;
  processes: number;
}

export interface ReleasePoint {
  slug: string;
  name: string;
  release: string | null;
  lineage: string | null;
  is_demo: boolean;
  is_active: boolean;
  imported_at: string;
  counted_at: string;
  origin: "import" | "backfill";
  counts: ReleaseCounts;
  /** Share of the release's value rows carrying a number; `null` without rows. */
  filled_share_pct: number | null;
  /** The previous release of the same lineage; `change` is against it. */
  previous_slug: string | null;
  change: ReleaseCounts | null;
}

export interface DashboardReleaseHistory {
  demo: DashboardDemoFilter;
  points: ReleasePoint[];
}

export interface ActivityMonth {
  month: string;
  studies: number;
  charts: number;
  notebooks: number;
}

export interface ActivityEvent {
  entity_type: string;
  entity_id: number;
  entity_label: string;
  action: string;
  created_at: string;
}

export interface AIDay {
  day: string;
  requests: number;
  artifacts: number;
  fetches: number;
}

export interface DashboardActivity {
  studies: number;
  charts: number;
  notebooks: number;
  own_materials: number;
  months: ActivityMonth[];
  actions: Record<string, number>;
  recent: ActivityEvent[];
  ai: {
    today: AIDay;
    ai_daily_limit: number;
    notebook_daily_limit: number;
    artifact_daily_limit: number;
    fetch_daily_limit: number;
    days: AIDay[];
  };
}

export type DashboardSection = "visao" | "propriedades" | "processos" | "qualidade" | "atividade";

// --- Auth (login com Google) ------------------------------------------------

export interface CurrentUser {
  id: number;
  email: string;
  name: string;
  avatar_url: string | null;
  project_id: number;
}

// --- Billing (assinatura Stripe) --------------------------------------------

/** `subscription` é o portão de D-46; `open` libera o uso a qualquer login Google (D-83). */
export type AccessMode = "subscription" | "open";

export interface BillingStatus {
  /** A verdade da assinatura, e só ela — não diz se o portão admite. */
  active: boolean;
  status: string | null;
  current_period_end: string | null;
  access_mode: AccessMode;
  /** O que o portão lê: assinatura ativa, ou acesso aberto. */
  has_access: boolean;
  /** Se este usuário pode alterar o catálogo compartilhado. */
  can_edit_catalog: boolean;
}

export interface CheckoutSession {
  url: string;
}

export interface PortalSession {
  url: string;
}

// --- Saved charts (map configurations) ----------------------------------------

export interface SavedChartIn {
  name: string;
  configuration: Record<string, unknown>;
}

export interface SavedChart {
  id: number;
  name: string;
  configuration: Record<string, unknown>;
  created_at: string;
}

export interface SavedChartListItem {
  id: number;
  name: string;
  created_at: string;
}

// --- Saved views (D-209) ---------------------------------------------------
// A reader's tabs on a database screen, kept in the account. Mirrors
// `app/schemas/saved_view.py`; `config` never carries a number about a
// material, only slugs the server lists.

export type SavedViewScope = "catalogo" | "processos" | "glossario" | "painel" | "inicio" | "comparador";
export type SavedViewKind = "table" | "gallery" | "list" | "layout";

export interface SavedViewConfig {
  filters?: Record<string, string | null>;
  sort?: { field: string; direction: "asc" | "desc" } | null;
  columns?: string[] | null;
  blocks?: string[] | null;
  hidden?: string[] | null;
  /** D-303: the link of a saved comparison, without the "?". */
  address?: string | null;
}

export interface SavedViewIn {
  scope: SavedViewScope;
  name: string;
  kind: SavedViewKind;
  config?: SavedViewConfig;
}

export interface SavedViewPatch {
  name?: string;
  kind?: SavedViewKind;
  config?: SavedViewConfig;
  position?: number;
}

export interface SavedView {
  id: number;
  scope: SavedViewScope;
  name: string;
  kind: SavedViewKind;
  config: SavedViewConfig;
  position: number;
  created_at: string;
  updated_at: string;
}

// --- My Records (P1-4) -----------------------------------------------------

/** The two universes a bookmark can point into — the engine's own word (D-58). */
export type Universe = "material" | "process";

/**
 * One bookmarked record, carrying the record itself rather than its id.
 *
 * `universe` is explicit rather than inferred from which of the two record
 * fields is null: inference works and is one silent assumption away from
 * breaking the day a third universe arrives.
 */
export interface Bookmark {
  universe: Universe;
  /** When it was starred, or when it was last opened. */
  at: string;
  material: MaterialListItem | null;
  process: Process | null;
}

/** Everything the user's own space shows, in one request. */
export interface MyRecords {
  favorites: Bookmark[];
  recents: Bookmark[];
  own_records: MaterialListItem[];
  /** The processes this reader created or duplicated (D-320). */
  own_processes?: Process[];
}

// --- Find Similar (P2) ------------------------------------------------------

/**
 * Which properties "similar" means, and how many neighbours to return.
 *
 * `property_slugs` has no default on the server, deliberately: defaulting to
 * "every property the reference happens to have" would let the catalogue's
 * recording habits choose the question without the reader seeing it chosen. The
 * interface proposes a basis; the request states one.
 */
/** How a difference on one property counts (D-120). */
export type NearnessCriterion = "both" | "at_most" | "at_least";

export interface SimilarRequest {
  property_slugs: string[];
  limit?: number;
  /** Positive factor per basis slug (0 < w <= 10); omitted = 1 (D-120). */
  weights?: Record<string, number>;
  /** One-sided criterion per basis slug; omitted = "both" (D-120). */
  criteria?: Record<string, NearnessCriterion>;
  /** "100% se dentro de ±x%" (D-155): 0 < x <= 100; omitted = no band. */
  tolerance_pct?: number;
  /**
   * Per-property tolerance (D-158): basis slug -> x, same bounds. Overrides
   * `tolerance_pct` for that property only; a slug outside the basis is a 422.
   */
  tolerances?: Record<string, number>;
}

export interface Neighbour {
  record_id: number;
  name: string;
  class_name: string;
  class_slug: string;
  is_demo: boolean;
  is_own_record: boolean;
  /**
   * Dimensionless, and comparable only *within one answer*: the scaling comes
   * from that pool's own spread, so 0.4 here and 0.4 in another run are not the
   * same statement.
   */
  distance: number;
  rank: number;
  /** Per-property squared contribution, so a position can be explained. */
  contributions: Record<string, number>;
  /** Properties where a one-sided criterion accepted a real difference. */
  satisfied: string[];
  /** Basis properties inside the reference ± x% band (D-155). */
  within_tolerance: string[];
  /** How many basis properties match; `null` when no tolerance was asked. */
  tolerance_matches: number | null;
}

/** The band one basis property ran with, in the reading unit (D-155). */
export interface ToleranceBand {
  slug: string;
  label: string;
  /** `null` on a scale without a true zero, where a percentage means nothing. */
  low: number | null;
  high: number | null;
  unit: string;
  applicable: boolean;
  /** The percentage this band was drawn with: its own or the global (D-158). */
  tolerance_pct: number;
}

/** A record that could not be placed on the basis, and what it lacked. */
export interface SimilarExcluded {
  record_id: number;
  name: string;
  missing_slugs: string[];
  missing_labels: string[];
}

export interface Similar {
  reference_id: number;
  reference_name: string;
  basis: string[];
  basis_labels: string[];
  neighbours: Neighbour[];
  excluded: SimilarExcluded[];
  /** Basis properties every record agreed on: they separated nobody. */
  degenerate: string[];
  degenerate_labels: string[];
  /** Basis properties measured linearly despite asking for log space. */
  linear_fallback: string[];
  linear_fallback_labels: string[];
  /** The weight and criterion every basis property ran with (D-120). */
  weights: Record<string, number>;
  criteria: Record<string, NearnessCriterion>;
  /** The global tolerance that ran (D-155); `null` when none was asked. */
  tolerance_pct: number | null;
  /** One per basis property with a tolerance, global or its own (D-158). */
  tolerance_bands: ToleranceBand[];
}

// --- Engineering Solver & Performance Index Finder (P2) ---------------------

/** One number the designer supplies. Never a material property. */
export interface DesignVariable {
  key: string;
  label: string;
  /** Canonical unit the value must already be in. */
  unit: string;
  help_text: string;
  /** D-220: illustrative value, offered behind "Usar o exemplo"; null when a support fills it. */
  example?: number | null;
}

/**
 * A named end condition that fills one design variable.
 *
 * A choice and not a hidden constant: the beam deflection constant and the
 * Euler end-fixity factor are what make two otherwise identical briefs give
 * different answers, so the reader has to see which one ran.
 */
export interface SupportCondition {
  key: string;
  label: string;
  variable_key: string;
  value: number;
  note: string | null;
}

/**
 * One standard load case: the derivation, and the index it yields.
 *
 * This is both halves of the item. Read by facet (`function_label`,
 * `constraint_label`, `objective_label`) it is the Performance Index Finder;
 * filled in with numbers it is the Engineering Solver's brief. `index_expression`
 * is joined from the index catalogue at read time and never authored alongside
 * the case, so the formula on screen is the one that runs.
 */
export interface LoadCase {
  key: string;
  label: string;
  summary: string;
  function_label: string;
  constraint_label: string;
  objective_label: string;
  free_variable_label: string;
  fixed_labels: string[];
  derivation: string[];
  reference: string;
  index_slug: string;
  index_name: string | null;
  index_expression: string | null;
  index_goal: string | null;
  /**
   * The same derivation read against cost (D-65): ρ·Cm in place of ρ in the
   * material grouping. Carried beside the mass index, not in place of it — a
   * case answers two objectives and the reader chooses which one runs.
   */
  cost_index_slug: string;
  cost_index_name: string | null;
  cost_index_expression: string | null;
  cost_objective_label: string;
  objective_unit: string;
  free_unit: string;
  variables: DesignVariable[];
  supports: SupportCondition[];
}

/** Which of a case's two indices to run. Defaults to the mass on the server. */
export type SolverObjective = "massa" | "custo";

export interface SolveRequest {
  case_key: string;
  /** One value per design variable, in that variable's canonical unit. */
  inputs: Record<string, number>;
  objective?: SolverObjective;
  limit?: number;
  /** D-270: size only these records (the tray, a selection's candidates); absent = the whole catalogue. */
  material_ids?: number[] | null;
}

export interface SolvedRecord {
  record_id: number;
  name: string;
  class_name: string;
  class_slug: string;
  is_demo: boolean;
  is_own_record: boolean;
  rank: number;
  index_value: number;
  /** The objective — a mass, or a material cost — in `objective_unit`. */
  objective_value: number;
  /** The free variable — section area or plate thickness — in `free_unit`. */
  free_value: number;
}

/** A material that could not be dimensioned, and what it lacked. */
export interface SolverExcluded {
  record_id: number;
  name: string;
  missing_slugs: string[];
  missing_labels: string[];
  reason: string;
}

export interface SolveResult {
  case: LoadCase;
  inputs: Record<string, number>;
  /**
   * Which objective ran, and the index that answered it — on the result rather
   * than read off the case, because a case carries two indices and showing the
   * other one would make the screen disagree with the number under it.
   */
  objective: SolverObjective;
  objective_label: string;
  index_slug: string;
  index_name: string | null;
  index_expression: string | null;
  /**
   * Pure geometry and load: the same number for every material in the run,
   * which is what makes the ordering the index's ordering. Returned so the
   * reader can check a mass by hand — mass = structural factor / index.
   */
  structural_factor: number;
  free_structural_factor: number;
  objective_unit: string;
  free_unit: string;
  /**
   * Derived by Pint from the canonical units, never declared by hand — and on a
   * cost run *not* the answer's unit: `custo_massa` is dimensionless, so the
   * dimension comes out as a mass and `objective_note` says why.
   */
  objective_dimension: string;
  free_dimension: string;
  objective_note: string | null;
  solved: SolvedRecord[];
  excluded: SolverExcluded[];
}

// --- Part Cost Estimator (P3) -----------------------------------------------

export interface CostRequest {
  material_id: number;
  /** Finished part mass, kg — from the Solver, or measured. */
  part_mass: number;
  batch_size: number;
  write_off_years?: number;
  load_factor?: number;
}

/**
 * One estimate, decomposed.
 *
 * The sum is `total`; the parts are the point. Each behaves differently with
 * the batch: `material` is a floor no batch can get under, `tooling` falls as
 * 1/n, and the two time terms do not move with n at all.
 */
export interface CostTerms {
  material: number;
  tooling: number;
  overhead: number;
  capital: number;
  total: number;
  /** The share a larger batch could still remove — the tooling term. */
  batch_sensitive: number;
}

/**
 * One point on the unit cost × batch size curve C(n) (ADR 0004).
 *
 * Computed strictly on the server:
 * C(n) = C_base + C_t / n
 */
export interface CostCurvePoint {
  batch_size: number;
  cost: number;
}

export interface CostedProcess {
  process_id: number;
  process_slug: string;
  process_name: string;
  class_name: string;
  rank: number;
  terms: CostTerms;
  curve?: CostCurvePoint[];
}

/** A process that could not be priced, and what it lacked. */
export interface UncostedProcess {
  process_id: number;
  process_slug: string;
  process_name: string;
  missing_slugs: string[];
  missing_labels: string[];
  reason: string;
}

export interface CostResult {
  material_id: number;
  material_name: string;
  part_mass: number;
  batch_size: number;
  write_off_years: number;
  load_factor: number;
  material_cost_per_mass: number;
  /**
   * What the answer is denominated in. Money is not a physical quantity and the
   * catalogue never recorded a currency, so the screen says this instead of
   * printing a symbol nobody declared.
   */
  monetary_unit_note: string;
  costed: CostedProcess[];
  uncosted: UncostedProcess[];
  /** Extensão log-log da figura C(n), calculada no servidor (ADR 0004). */
  domain?: CostDomain | null;
}

export interface CostDomain {
  x: [number, number];
  y: [number, number];
  /** Lotes das curvas mais o atual, em ordem: as linhas da tabela da figura. */
  batch_sizes: number[];
}

/** `POST /api/custo/curvas`: the materials of a comparison, priced with one part and one batch. */
export interface CostCurvesRequest {
  material_ids: number[];
  part_mass: number;
  batch_size: number;
  write_off_years?: number;
  load_factor?: number;
  /** Fixes the process of some materials: their curve is that process's own (D-251). */
  process_choices?: ProcessChoice[];
}

/** The process a reader picked for one compared material (D-251). */
export interface ProcessChoice {
  material_id: number;
  process_id: number;
}

/** A process that can price a material: what the reader may choose (D-251). */
export interface ProcessOption {
  process_id: number;
  process_slug: string;
  process_name: string;
}

/** The cheapest way of making the part at one batch size (D-234). */
export interface MaterialCurvePoint {
  batch_size: number;
  cost: number;
  process_id: number;
  process_slug: string;
  process_name: string;
}

/**
 * One material's cost × batch curve: the lower envelope of its processes, computed
 * on the server. `points` is empty, with `reason` in words, when it could not be
 * priced; `current` is the point at the batch asked for (the figure's marker).
 */
export interface MaterialCostCurve {
  material_id: number;
  material_name: string | null;
  points: MaterialCurvePoint[];
  current: MaterialCurvePoint | null;
  reason: string | null;
  /** The process the curve was fixed to (D-251); `null` is the lower envelope. */
  chosen_process_id: number | null;
  /** Every process that could price the material, for the reader's choice. */
  process_options: ProcessOption[];
}

export interface CostCurves {
  batch_size: number;
  curves: MaterialCostCurve[];
  /** Extensão log-log comum a todas as curvas (ADR 0004); `null` sem nenhuma curva. */
  domain: CostDomain | null;
  monetary_unit_note: string;
}

// --- Eco Audit (P3) ----------------------------------------------------------

/** One way of moving a finished part. A closed, seeded vocabulary. */
export interface TransportMode {
  slug: string;
  name: string;
  description: string | null;
  /**
   * MJ and kg CO₂ per tonne-kilometre. `null` means nobody catalogued it — a
   * state, never a zero, and the audit says so in the transport phase.
   */
  energy_intensity: number | null;
  carbon_intensity: number | null;
  is_demo: boolean;
}

/**
 * Which of the two service models runs, and its own numbers.
 *
 * They are not variants of one model: in `estatico` the part's mass does not
 * appear at all, so lightweighting saves nothing in the use phase; in `movel`
 * it is a linear factor. Sending a field belonging to the other model is
 * refused by the API, never ignored.
 */
export type UseModel = "estatico" | "movel";

export interface EcoUseIn {
  model: UseModel;
  power_watts?: number | null;
  duty_cycle?: number | null;
  distance_km?: number | null;
  mobile_intensity?: number | null;
  life_years?: number | null;
  carbon_per_energy?: number | null;
}

/** The seven end-of-life routes (D-121). What each costs is read from the
 * catalogue per material; a route without its factor is unavailable. */
export type EndOfLifeRoute =
  | "aterro"
  | "incineracao"
  | "subciclagem"
  | "reciclagem"
  | "remanufatura"
  | "reuso"
  | "nenhum";

export interface EndOfLifeRouteInfo {
  slug: EndOfLifeRoute;
  label: string;
  description: string;
  energy_property: string | null;
  carbon_property: string | null;
  /** Visible materials carrying both factors; 0 = unavailable for all. */
  materials_with_factor: number;
}

/** One line of the bill of materials. */
export interface EcoComponentIn {
  name?: string | null;
  material_id: number;
  process_id: number;
  /** Mass of ONE unit, kg. */
  unit_mass: number;
  quantity?: number;
  recycled_fraction?: number;
  end_of_life?: EndOfLifeRoute;
}

export interface EcoTransportLegIn {
  mode: string;
  distance_km: number;
}

/**
 * Two shapes, never mixed: the product (`components` + `transport_legs`) or
 * the single part (`material_id`, `process_id`, `part_mass`, `transport_mode`).
 */
export interface EcoAuditRequest {
  components?: EcoComponentIn[];
  transport_legs?: EcoTransportLegIn[];
  material_id?: number;
  /** Required: an eco audit of a part is an audit of *making* the part. */
  process_id?: number;
  part_mass?: number;
  recycled_fraction?: number;
  transport_mode?: string;
  transport_distance_km?: number;
  use: EcoUseIn;
  end_of_life?: EndOfLifeRoute;
}

/**
 * One phase of the life, with energy and carbon answered independently.
 *
 * They read different catalogued data, so a phase can be known in megajoules
 * and unknown in kilograms of CO₂ — which is why each carries its own absence
 * and its own written reason (D-24).
 */
export interface EcoPhase {
  phase: string;
  label: string;
  energy: number | null;
  carbon: number | null;
  detail: string;
  energy_missing: string[];
  carbon_missing: string[];
  energy_reason: string | null;
  carbon_reason: string | null;
}

/** The heaviest phase of one quantity, or the reason nobody can name one. */
export interface EcoDominance {
  phase: string | null;
  label: string | null;
  share: number | null;
  refusal: string | null;
}

export interface EcoComponentOut {
  name: string;
  material_id: number;
  material_name: string;
  process_id: number;
  process_name: string;
  quantity: number;
  unit_mass: number;
  mass_in_part: number;
  mass_bought: number;
  scrap_fraction: number;
  recycled_fraction: number;
  end_of_life: EndOfLifeRoute;
  end_of_life_label: string;
  /** material, manufatura, fim-de-vida — the phases a component owns. */
  phases: EcoPhase[];
}

export interface EcoTransportLegOut {
  mode: TransportMode;
  distance_km: number;
  energy: number | null;
  carbon: number | null;
  energy_missing: string[];
  carbon_missing: string[];
  energy_reason: string | null;
  carbon_reason: string | null;
}

/**
 * One step of the eco waterfall, in data coordinates (D-216, ADR 0004).
 * `value` is `null` when the phase could not be computed (with `reason`); such a
 * step does not move the running total, and is never drawn as zero.
 */
export interface EcoWaterfallStep {
  phase: string;
  label: string;
  value: number | null;
  start: number | null;
  end: number | null;
  reason: string | null;
}

export interface EcoWaterfall {
  quantity: "energy" | "carbon";
  unit: string;
  steps: EcoWaterfallStep[];
  /** `value: null` when any phase is absent: a total over four of five is a subtotal. */
  total: EcoWaterfallStep;
  /** `[low, high]` of the value axis; always contains the baseline 0. */
  domain: [number, number];
}

export interface EcoAuditResult {
  components: EcoComponentOut[];
  transport_legs: EcoTransportLegOut[];
  /** Single-part fields: filled only for one component / one leg. */
  material_id: number | null;
  material_name: string | null;
  process_id: number | null;
  process_name: string | null;
  transport_mode: TransportMode | null;
  /** Sum over the legs. */
  transport_distance_km: number;
  /** What the product weighs, and what had to be bought to make it. */
  mass_in_part: number;
  mass_bought: number;
  scrap_fraction: number | null;
  recycled_fraction: number | null;
  use_model: UseModel;
  end_of_life: EndOfLifeRoute | null;
  phases: EcoPhase[];
  /** `null` when any phase is absent: a total over four of five is a subtotal. */
  total_energy: number | null;
  total_carbon: number | null;
  energy_dominance: EcoDominance;
  carbon_dominance: EcoDominance;
  energy_waterfall: EcoWaterfall;
  carbon_waterfall: EcoWaterfall;
  energy_unit: string;
  carbon_unit: string;
  carbon_unit_note: string;
  recycling_credit_note: string;
}

// --- Calculator defaults (D-216) ---------------------------------------------

/**
 * The numbers each calculator opens with, from `GET /api/padroes`. Premises the
 * reader may change, not facts about any material; the front keeps no copy.
 */
export interface DefaultsResult {
  custo: { batch_size: number; write_off_years: number; load_factor: number; note: string };
  eco: {
    use_model: UseModel;
    recycled_fraction: number;
    end_of_life: EndOfLifeRoute;
    transport_distance_km: number;
    static: {
      power_watts: number;
      duty_cycle: number;
      life_years: number;
      carbon_per_energy: number;
    };
    mobile: {
      distance_km: number;
      mobile_intensity: number;
      life_years: number;
      carbon_per_energy: number;
    };
    note: string;
  };
  baterias: {
    archetype_slug: string;
    chemistry_slug: string;
    voltage_v: number;
    energy_kwh: number;
    power_kw: number;
    dod: number;
    /** `null`: the chemistry's own cell until the reader names a capacity. */
    cell_capacity_ah: number | null;
    mass_packing_factor: number;
    volume_packing_factor: number;
    cost_packing_factor: number;
    note: string;
  };
  dimensionar: { objective: SolverObjective; limit: number };
}

// --- Synthesizer (P3) --------------------------------------------------------

/** Os três tipos de síntese. */
export type SynthesisKind = "composito" | "espuma" | "painel";

/**
 * Uma lei de mistura ou de escala.
 *
 * `basis` é o quanto se pode confiar no número que ela produz: `exato` é
 * conservação de massa ou definição, `limites` é um par que depende de algo que
 * o catálogo não registra (a direção), `empirico` é ajuste experimental.
 */
export interface SynthesisRule {
  key: string;
  label: string;
  formula: string;
  basis: "exato" | "limites" | "empirico";
  basis_label: string;
}

export interface SynthesisKindInfo {
  kind: SynthesisKind;
  label: string;
  note: string;
  /** Slug da propriedade → a lei que roda nela. */
  rules: Record<string, SynthesisRule>;
  /**
   * Slug → por que este tipo **não** sintetiza aquela propriedade. Um "não sei"
   * com motivo é resposta; um silêncio não é.
   */
  without_rule: Record<string, string>;
}

export interface SynthesisRequest {
  kind: SynthesisKind;
  name: string;
  class_id: number;
  description?: string | null;
  /** Num painel, é a **face**. */
  parent_a_id: number;
  /** Num compósito e num painel (o **núcleo**). Numa espuma é recusado. */
  parent_b_id?: number | null;
  volume_fraction?: number | null;
  relative_density?: number | null;
  /**
   * Espessura de cada face e do núcleo, na mesma unidade. Qual unidade é não
  * importa: toda regra do painel lê só a razão entre as duas. Mandar estes
  * campos noutro tipo é recusado, nunca ignorado.
   */
  face_thickness?: number | null;
  core_thickness?: number | null;
}

export interface SynthesizedValue {
  slug: string;
  name: string;
  canonical_unit: string | null;
  /** Escalar, ou `null` quando a regra devolveu um par de limites. */
  value: number | null;
  value_min: number | null;
  value_max: number | null;
  rule: SynthesisRule;
  /** A pior qualidade entre os valores dos pais que a regra leu. */
  quality: string;
}

export interface SynthesisSkipped {
  slug: string;
  name: string;
  reason: string;
}

export interface SynthesisPreview {
  kind: SynthesisKind;
  kind_label: string;
  kind_note: string;
  parents: string[];
  parameters: Record<string, number>;
  values: SynthesizedValue[];
  skipped: SynthesisSkipped[];
}

export interface SynthesisResult extends SynthesisPreview {
  material_id: number;
  material_name: string;
}

// --- Varredura de família (D-144) --------------------------------------------

export type SweepKind = "painel" | "composito";
export type SweepSpacing = "linear" | "log";

export interface SweepRequest {
  kind: SweepKind;
  /** Painel: a **face**. Compósito: o primeiro constituinte. */
  parent_a_id: number;
  /** Painel: o **núcleo**. Compósito: o segundo constituinte. */
  parent_b_id: number;
  start: number;
  stop: number;
  steps: number;
  spacing: SweepSpacing;
  index: IndexIn;
}

export interface SweepIndexOut {
  name: string | null;
  expression: string;
  goal: string;
  dimension: string;
}

export interface SweepProperty {
  slug: string;
  name: string;
  canonical_unit: string | null;
  display_unit: string | null;
  rule: SynthesisRule;
}

export interface SweepValue {
  slug: string;
  value: number | null;
  value_min: number | null;
  value_max: number | null;
  quality: string;
  display_value: number | null;
  display_min: number | null;
  display_max: number | null;
}

export interface SweepStep {
  position: number;
  parameter: number;
  parameters: Record<string, number>;
  /** Escalar, ou `null` quando o índice leu um par de limites (Reuss–Voigt). */
  index_value: number | null;
  index_min: number | null;
  index_max: number | null;
  quality: string;
  values: SweepValue[];
}

export interface SweepSkippedStep {
  position: number;
  parameter: number;
  parameters: Record<string, number>;
  reason: string;
}

export interface SweepResult {
  kind: string;
  kind_label: string;
  kind_note: string;
  parents: string[];
  variable: string;
  variable_label: string;
  spacing: string;
  grid: number[];
  note: string;
  index: SweepIndexOut;
  properties: SweepProperty[];
  steps: SweepStep[];
  skipped: SweepSkippedStep[];
  absent: SynthesisSkipped[];
}

// --- Battery Designer (P4 / Módulo S) ----------------------------------------

export type ThermalSafetyLevel =
  | "BAIXA"
  | "MODERADA"
  | "MEDIA"
  | "ALTA"
  | "MUITO_ALTA";

// Ragone (D-145): energia × potência específicas das químicas, com linhas de
// iso-tempo (E = P·t) calculadas no backend.
export interface RagonePoint {
  slug: string;
  name: string;
  /** Wh/kg, da célula. */
  specific_energy: number;
  /** W/kg, da célula; a base (pico ou contínua) não está declarada no catálogo. */
  specific_power: number;
  citation: string | null;
  source: string | null;
}

export interface RagoneAxis {
  key: string;
  label: string;
  unit: string;
  scale: "log";
  min_value: number;
  max_value: number;
}

export interface RagoneIsoTime {
  hours: number;
  label: string;
  points: { x: number; y: number }[];
}

export interface RagoneExcluded {
  slug: string;
  name: string;
  reason: string;
}

export interface RagoneResult {
  points: RagonePoint[];
  x_axis: RagoneAxis | null;
  y_axis: RagoneAxis | null;
  iso_time: RagoneIsoTime[];
  excluded: RagoneExcluded[];
  power_basis_note: string;
}

export interface BatteryChemistry {
  slug: string;
  name: string;
  formula: string;
  nominal_voltage: number;
  specific_energy: number;
  energy_density: number;
  specific_power: number;
  cycle_efficiency: number;
  cycle_life: number;
  cell_cost_per_kwh: number;
  thermal_safety: ThermalSafetyLevel;
  thermal_runaway_temp_c: number;
  operating_temp_min_c: number;
  operating_temp_max_c: number;
  max_continuous_c_rate: number;
  peak_c_rate: number;
  description: string;
  advantages: string[];
  limitations: string[];
  typical_applications: string[];
  /** A citação específica desta química, como o catálogo a guarda. */
  citation: string | null;
  /** O rótulo da fonte que registra o conjunto e a sua licença (M1). */
  source: string | null;
}

export interface ApplicationArchetype {
  slug: string;
  name: string;
  description: string;
  target_voltage: number;
  target_energy_kwh: number;
  target_power_kw: number;
  target_dod: number;
  recommended_chemistries: string[];
  default_cell_capacity_ah: number;
}

export interface PackDesignRequest {
  chemistry_slug: string;
  target_voltage_v: number;
  target_energy_kwh: number;
  target_power_kw: number;
  dod?: number;
  cell_capacity_ah?: number | null;
  mass_packing_factor?: number;
  volume_packing_factor?: number;
  cost_packing_factor?: number;
}

export interface PackDesignResult {
  chemistry: BatteryChemistry;
  series_cells_ns: number;
  parallel_strings_np: number;
  total_cells: number;
  cell_capacity_ah: number;
  cell_energy_wh: number;
  cell_mass_kg: number;
  cell_volume_l: number;
  cell_peak_power_w: number;
  nominal_voltage_v: number;
  pack_capacity_ah: number;
  gross_energy_kwh: number;
  usable_energy_kwh: number;
  peak_power_kw: number;
  max_continuous_discharge_c_rate: number;
  dod: number;
  cells_mass_kg: number;
  pack_mass_kg: number;
  mass_overhead_kg: number;
  mass_packing_factor: number;
  cells_volume_l: number;
  pack_volume_l: number;
  volume_overhead_l: number;
  volume_packing_factor: number;
  pack_specific_energy_wh_kg: number;
  pack_energy_density_wh_l: number;
  cell_cost_total_usd: number;
  pack_cost_total_usd: number;
  cost_overhead_usd: number;
  cost_packing_factor: number;
  cycle_life_at_dod: number;
  levelized_cost_per_kwh_cycle: number;
  thermal_safety: ThermalSafetyLevel;
  thermal_guidelines: string[];
}

export interface BatteryComparisonRequest {
  target_voltage_v: number;
  target_energy_kwh: number;
  target_power_kw: number;
  dod?: number;
  cell_capacity_ah?: number | null;
  mass_packing_factor?: number;
  volume_packing_factor?: number;
  cost_packing_factor?: number;
}

export interface ChemistryComparisonItem {
  chemistry_slug: string;
  chemistry_name: string;
  pack_mass_kg: number;
  pack_volume_l: number;
  pack_cost_usd: number;
  cycle_life: number;
  levelized_cost_per_kwh_cycle: number;
  pack_specific_energy_wh_kg: number;
  pack_energy_density_wh_l: number;
  thermal_safety: ThermalSafetyLevel;
  series_cells_ns: number;
  parallel_strings_np: number;
  total_cells: number;
  usable_energy_kwh: number;
}

export interface BatteryComparisonResult {
  target_voltage: number;
  target_energy_kwh: number;
  target_power_kw: number;
  dod: number;
  items: ChemistryComparisonItem[];
  lightest_slug: string;
  most_compact_slug: string;
  lowest_upfront_cost_slug: string;
  most_durable_slug: string;
  lowest_levelized_cost_slug: string;
  safest_slug: string;
  technical_summary: string;
}

// --- Cadernos (D-92) ---------------------------------------------------------

export type NotebookChatGoal = "padrao" | "guia" | "personalizado";
export type NotebookResponseLength = "curta" | "padrao" | "longa";
/** Phase 1 kinds, then the external ones of phase 3 (D-97). */
export type NotebookSourceKind =
  | "arquivo"
  | "texto"
  | "ficha"
  | "estudo"
  | "site"
  | "youtube"
  | "artigo"
  | "wikipedia";

/** One passage an answer cites, copied into the answer so it stays readable
 * after its source is removed. */
export interface NotebookCitation {
  number: number;
  chunk_id: number;
  source_id: number;
  source_title: string;
  /** An external source's address and the credit its licence asks for (D-97),
   * copied like the title. `null`/absent for the phase 1 kinds and for
   * citations stored before phase 3. */
  source_url?: string | null;
  source_attribution?: string | null;
  heading: string | null;
  page_start: number | null;
  page_end: number | null;
  /**
   * Where the passage sits in the source's text, half-open (D-233). `null`/absent
   * for a passage stored before the positions existed: the reader then looks the
   * excerpt up by words, as before. Never a guessed number.
   */
  char_start?: number | null;
  char_end?: number | null;
  excerpt: string;
}

export interface NotebookParagraph {
  text: string;
  /** Numbers of `citations`, 1-based, in reading order. */
  citations: number[];
}

export interface NotebookAnswer {
  paragraphs: NotebookParagraph[];
  citations: NotebookCitation[];
  not_found: boolean;
  /** Why a paragraph was left out — never silently repaired. */
  withheld: string[];
  /** D-252: the search used words alone because the embeddings did not answer this time. */
  retrieval_degraded?: boolean;
}

export interface NotebookMessage {
  id: number;
  role: "user" | "assistant";
  created_at: string;
  text: string | null;
  answer: NotebookAnswer | null;
}

export interface NotebookSource {
  id: number;
  kind: NotebookSourceKind | string;
  title: string;
  origin: string | null;
  status: string;
  error: string | null;
  char_count: number;
  page_count: number | null;
  selected: boolean;
  truncated: boolean;
  created_at: string;
  /** External sources only (D-97); `null`/absent when the source has none. */
  url?: string | null;
  attribution?: string | null;
  license?: string | null;
  /** The curated part of where it came from. Only keys with a value are
   * present — an absent key is unknown, to be written out as such (D-24). */
  details?: NotebookSourceDetails | null;
}

export interface NotebookSourceDetails {
  authors?: string[];
  year?: number;
  venue?: string;
  doi?: string;
  /** Where an open-access copy of an article lives. */
  oa_url?: string;
  channel?: string;
  video_id?: string;
  /** How a video's transcript arrived — pasted by the student today. */
  transcript_origin?: "automatica" | "colada" | string;
  found_via?: "link" | "busca_web" | string;
  site_name?: string;
  revision_id?: number | string;
  /** ISO 8601 moment the server fetched it. */
  fetched_at?: string;
}

export interface NotebookSourceDetail extends NotebookSource {
  content: string;
}

/** D-235b: a ready-made notebook, as the "Criar caderno" gallery shows it. */
export type NotebookTemplateId = "disciplina" | "prova" | "tcc" | "branco";

export interface NotebookTemplate {
  id: NotebookTemplateId;
  title: string;
  emoji: string;
  description: string;
  note_titles: string[];
}

export interface NotebookNote {
  id: number;
  title: string;
  body: string;
  origin: "manual" | "chat" | "estudio" | string;
  citations: NotebookCitation[] | null;
  created_at: string;
  updated_at: string;
}

export interface NotebookUsage {
  used: number;
  limit: number;
  remaining: number;
}

export interface NotebookSummary {
  id: number;
  title: string;
  emoji: string;
  source_count: number;
  /** D-218: archived notebooks leave the default list. */
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notebook {
  id: number;
  title: string;
  emoji: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
  chat_goal: NotebookChatGoal;
  chat_instructions: string | null;
  response_length: NotebookResponseLength;
  /** The notebook guide. `null` is "not written yet", never "nothing to say". */
  summary: NotebookAnswer | null;
  suggested_questions: string[];
  sources: NotebookSource[];
  notes: NotebookNote[];
  usage: NotebookUsage;
  /** Requests to outside sources today — pages, videos, searches (D-97). */
  fetch_usage: NotebookUsage;
  max_sources: number;
  ai_enabled: boolean;
  ai_simulated: boolean;
  ai_notice: string;
}

export interface NotebookUpdate {
  title?: string;
  emoji?: string;
  chat_goal?: NotebookChatGoal;
  chat_instructions?: string;
  response_length?: NotebookResponseLength;
  /** `true` archives, `false` brings it back (D-218). */
  archived?: boolean;
}

export interface NotebookChat {
  question: NotebookMessage;
  answer: NotebookMessage;
  usage: NotebookUsage;
}

// --- Fontes externas (D-97) --------------------------------------------------

export type NotebookSearchProvider = "openalex" | "wikipedia" | "web";

/** A web page, by its address; the server fetches it. `url` ≤ 500 chars. */
export interface NotebookUrlSourceRequest {
  url: string;
}

/** A video. There is no automatic transcript: without `transcript` the
 * answer asks for it (`needs_transcript`). */
export interface NotebookYoutubeSourceRequest {
  url: string;
  transcript?: string;
}

export interface NotebookYoutubeResult {
  /** `null` exactly when `needs_transcript` is true. */
  source: NotebookSource | null;
  needs_transcript: boolean;
  video_title: string | null;
  reason: string | null;
}

/** `query` ≤ 300 chars. */
export interface NotebookSearchRequest {
  provider: NotebookSearchProvider;
  query: string;
}

export interface NotebookSearchResult {
  provider: NotebookSearchProvider;
  /** What `NotebookExternalSourceRequest.key` sends back. */
  key: string;
  title: string;
  subtitle: string | null;
  snippet: string | null;
  url: string | null;
  license: string | null;
  /** False when there is no text to add — shown, not selectable. */
  has_text: boolean;
  already_added: boolean;
}

export interface NotebookSearch {
  results: NotebookSearchResult[];
  notice: string | null;
  /** Google's Search Suggestions for a web search — third-party HTML, to be
   * rendered only inside a sandboxed `<iframe srcdoc>`. */
  search_entry_point_html: string | null;
}

/** A search result, added: the server fetches again by `key` (≤ 500 chars). */
export interface NotebookExternalSourceRequest {
  provider: NotebookSearchProvider;
  key: string;
}

export interface NotebookSourceCapability {
  enabled: boolean;
  /** Why it is off, in pt-BR; `null` when it is on. */
  reason: string | null;
}

export interface NotebookSourceCapabilities {
  link: NotebookSourceCapability;
  youtube: NotebookSourceCapability;
  openalex: NotebookSourceCapability;
  wikipedia: NotebookSourceCapability;
  web: NotebookSourceCapability;
}

// --- Estúdio (D-94) ----------------------------------------------------------

export type StudioTool =
  | "report"
  | "flashcards"
  | "quiz"
  | "table"
  | "mindmap"
  | "audio"
  | "video"
  | "slides"
  | "infographic";
/** `gerando` past its deadline arrives as `falhou`, derived by the API. */
export type StudioStatus = "gerando" | "pronto" | "falhou";
export type StudioExport = "docx" | "csv" | "xlsx" | "svg" | "pptx" | "txt";

/** One card of the "Criar …" modal: a format, a template, a count, a level. */
export interface StudioChoice {
  slug: string;
  label: string;
  description: string;
  /** The template's instruction — what the pencil shows, and the model gets. */
  instructions: string;
  /** A data table template's columns. */
  columns: string[];
  amount: number | null;
}

export interface StudioToolSpec {
  slug: StudioTool;
  label: string;
  description: string;
  formats: StudioChoice[];
  templates: StudioChoice[];
  counts: StudioChoice[];
  difficulties: StudioChoice[];
  /** Whether the student picks the columns. */
  columns: boolean;
  exports: StudioExport[];
}

export interface StudioCatalog {
  tools: StudioToolSpec[];
  max_columns: number;
}

export interface StudioRequest {
  tool: StudioTool;
  format?: string | null;
  template?: string | null;
  instructions?: string | null;
  topic?: string | null;
  count?: string | null;
  difficulty?: string | null;
  columns?: string[];
}

/** The choices an artifact was made with, as the API stored them. */
export interface StudioOptions {
  format?: string | null;
  template?: string | null;
  instructions?: string | null;
  topic?: string | null;
  count?: string | null;
  difficulty?: string | null;
  columns?: string[];
}

export interface StudioArtifactSummary {
  id: number;
  tool: StudioTool;
  format: string | null;
  template: string | null;
  title: string;
  status: StudioStatus;
  error: string | null;
  source_count: number;
  /** Sections, cards, questions, rows or nodes; `null` until ready. */
  item_count: number | null;
  options: StudioOptions;
  created_at: string;
  updated_at: string;
}

export interface StudioReportContent {
  sections: { heading: string; paragraphs: NotebookParagraph[] }[];
}

export interface StudioFlashcard {
  front: string;
  back: string;
  citations: number[];
}

export interface StudioFlashcardsContent {
  cards: StudioFlashcard[];
}

export interface StudioQuestion {
  prompt: string;
  options: string[];
  /** 0-based position of the right option. */
  answer_index: number;
  hint: string;
  explanation: string;
  citations: number[];
}

export interface StudioQuizContent {
  questions: StudioQuestion[];
}

/** `ausente`: the sources do not have it. `omitida`: the check refused it.
 * Never an empty cell (D-24). */
export type StudioCellStatus = "ok" | "ausente" | "omitida";

export interface StudioCell {
  text: string | null;
  citations: number[];
  status: StudioCellStatus;
}

export interface StudioTableContent {
  columns: string[];
  rows: { cells: StudioCell[] }[];
}

export interface StudioMindMapNode {
  label: string;
  citations: number[];
  children: StudioMindMapNode[];
}

export interface StudioMindMapContent {
  root: StudioMindMapNode | null;
}

/** The mind map's geometry, computed by the API for the screen and the SVG
 * export alike — the client draws it and never lays it out. */
export interface MindMapLayout {
  width: number;
  height: number;
  nodes: {
    id: number;
    parent: number | null;
    label: string;
    lines: string[];
    depth: number;
    x: number;
    y: number;
    width: number;
    height: number;
    citations: number[];
  }[];
  edges: { source: number; target: number; x1: number; y1: number; x2: number; y2: number }[];
}

/** A two-host script (D-98): the browser's voice reads it, one line at a time.
 * The video reuses the deck and reads the slides' notes instead. */
export interface StudioAudioContent {
  title: string;
  lines: { speaker: 1 | 2; text: string; citations: number[] }[];
}

/** Slides — and the video, which narrates the same deck. */
export interface StudioDeckContent {
  title: string;
  slides: { title: string; bullets: string[]; notes: string; citations: number[] }[];
}

export interface StudioInfographicContent {
  title: string;
  subtitle: string;
  stats: { value: string; label: string; citations: number[] }[];
  points: { heading: string; text: string; citations: number[] }[];
  steps: { text: string; citations: number[] }[];
}

export type InfographicBlockKind = "title" | "subtitle" | "stat" | "point" | "step";

export interface InfographicBlock {
  kind: InfographicBlockKind;
  x: number;
  y: number;
  width: number;
  height: number;
  /** A stat's value, a point's heading, a step's number; the title's text. */
  heading_lines: string[];
  /** A stat's label, a point's or a step's text; the subtitle's text. */
  body_lines: string[];
  citations: number[];
  /** Palette tone, `0..5` — mapped to a token on screen. */
  tone: number;
  /** Position within its band, from 0. */
  index: number;
}

/** A line from one step to the next, arrowhead at `(x2, y2)`. */
export interface InfographicConnector {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** How one kind of block is typeset, in pixels. Text x is `x + pad_x`;
 * heading line k starts at `y + pad_y + k * heading_line`; the body follows
 * the headings plus `gap` (only when both are non-empty). */
export interface InfographicStyle {
  pad_x: number;
  pad_y: number;
  heading_size: number;
  heading_line: number;
  heading_char: number;
  heading_max_lines: number;
  body_size: number;
  body_line: number;
  body_char: number;
  body_max_lines: number;
  gap: number;
  /** A card's citation marks ("[1] [2]"): font size, and the end of their
   * baseline sits `marks_right` from the card's right edge and `marks_bottom`
   * from its bottom edge (text-anchor end). Zero for title and subtitle. */
  marks_size: number;
  marks_right: number;
  marks_bottom: number;
}

/** The infographic's geometry, computed by the API for the screen and the SVG
 * export alike — the client draws it, with the API's typesetting, and never
 * lays it out. */
export interface InfographicLayout {
  width: number;
  height: number;
  /** The orientation actually used (unknown ones fall back to `paisagem`). */
  orientation: string;
  blocks: InfographicBlock[];
  connectors: InfographicConnector[];
  styles: Record<InfographicBlockKind, InfographicStyle>;
}

export type StudioContent =
  | StudioReportContent
  | StudioFlashcardsContent
  | StudioQuizContent
  | StudioTableContent
  | StudioMindMapContent
  | StudioAudioContent
  | StudioDeckContent
  | StudioInfographicContent;

export interface StudioArtifact extends StudioArtifactSummary {
  content: StudioContent | null;
  citations: NotebookCitation[];
  withheld: string[];
  exports: StudioExport[];
  layout: MindMapLayout | null;
  /** The infographic's geometry; absent or `null` for every other tool. */
  infographic?: InfographicLayout | null;
}

export interface StudioList {
  artifacts: StudioArtifactSummary[];
  /** Finished today against the daily limit; running ones already count. */
  usage: NotebookUsage;
}

// --- Material curves (D-106, TM4) -------------------------------------------

/** What a curve answers. Closed: each kind pins its axes and opening scale. */
export type CurveKind = "TENSAO_DEFORMACAO" | "TEMPERATURA" | "TAXA" | "FADIGA" | "FLUENCIA";

export type CurveScale = "linear" | "log-x" | "log-y" | "log-log";

/** How many curves of one kind a material has — zero included (D-24). */
export interface CurveKindCount {
  kind: CurveKind;
  label: string;
  count: number;
}

export interface CurveSummary {
  id: number;
  kind: CurveKind;
  kind_label: string;
  title: string;
  x_quantity: string;
  x_quantity_label: string;
  y_quantity: string;
  y_quantity_label: string;
  parameter_quantity_label: string | null;
  series_count: number;
  point_count: number;
  source_label: string;
  is_demo: boolean;
  /** From the official catalogue (D-102): read-only here. */
  is_official?: boolean;
}

/** One point being written, in the curve's original units (TM4-d). */
export interface CurvePointIn {
  x: number;
  y: number;
  y_min?: number | null;
  y_max?: number | null;
}

export interface CurveSeriesIn {
  label?: string | null;
  conditions?: string | null;
  parameter?: number | null;
  parameter_unit?: string | null;
  points: CurvePointIn[];
}

/**
 * How the points of a series relate (D-118, TM4-c): `function` is one y per x
 * (x strictly increasing); `path` is a trajectory in the declared order, where
 * x may repeat or turn back (a hysteresis loop). A path has no value "at x".
 */
export type CurvePathKind = "function" | "path";

/** A whole curve being written; an update replaces it entirely (TM4-d). */
/** Engineering or true, as the source declares it (D-119). */
export type StrainMeasure = "engineering" | "true";
export type ModulusKind = "young" | "shear" | "bulk";

export interface CurveIn {
  kind: CurveKind;
  title: string;
  description?: string | null;
  x_quantity: string;
  x_unit: string;
  y_quantity: string;
  y_unit: string;
  x_label?: string | null;
  y_label?: string | null;
  parameter_quantity?: string | null;
  /** D-118; omitted is `function`. */
  path_kind?: CurvePathKind;
  series: CurveSeriesIn[];
  source_id?: number;
  source_label?: string;
  citation?: string | null;
  data_quality?: DataQuality;
  /** D-119: stress–strain only; `null` is "not declared". */
  strain_measure?: StrainMeasure | null;
  /** D-119: only where y is a modulus; `null` is "not declared". */
  modulus_kind?: ModulusKind | null;
}

export interface CurveQuantityOption {
  key: string;
  name: string;
  reading_unit: string;
  units: { unit: string; label: string }[];
}

/** What a kind of curve admits — the form's vocabulary, from the backend's own table. */
export interface CurveKindSpec {
  kind: CurveKind;
  label: string;
  x_quantities: CurveQuantityOption[];
  y_quantities: CurveQuantityOption[];
  parameter_quantities: CurveQuantityOption[];
}

export interface MaterialCurves {
  material_id: number;
  material_name: string;
  total: number;
  counts_by_kind: CurveKindCount[];
  curves: CurveSummary[];
}

export interface CurveUnitOption {
  unit: string;
  label: string;
}

/**
 * One axis of a curve, already resolved by the backend: the reading unit
 * (D-70), whether it is logarithmic, and the padded data domain in reading
 * units. The client maps data to pixels; it never computes the domain.
 */
export interface CurveAxis {
  quantity: string;
  quantity_label: string;
  /** The source's own axis title, when it gave one. */
  title: string | null;
  unit: string;
  /** Empty for a pure number (cycles, stress ratio). */
  unit_label: string;
  canonical_unit: string;
  original_unit: string;
  conversion_method: string;
  accepted_units: CurveUnitOption[];
  log: boolean;
  /** Why this axis may not be logarithmic, or `null` when it may. */
  log_refusal: string | null;
  domain: [number, number] | null;
}

export interface CurveParameter {
  quantity: string;
  quantity_label: string;
  unit: string;
  unit_label: string;
  canonical_unit: string;
  /** The units the reader may choose for the parameter (TM4-e). */
  accepted_units: CurveUnitOption[];
}

/** One row of the points table: reading units, the source's numbers, drawn or not. */
export interface CurvePoint {
  position: number;
  x: number;
  y: number;
  y_min: number | null;
  y_max: number | null;
  x_original: number;
  y_original: number;
  y_min_original: number | null;
  y_max_original: number | null;
  drawn: boolean;
}

export interface CurveSeries {
  id: number;
  position: number;
  label: string | null;
  conditions: string | null;
  parameter_value: number | null;
  parameter_original: number | null;
  parameter_original_unit: string | null;
  /** The polyline in data coordinates (reading units), in the source's order. */
  path: [number, number][];
  /** The band as a closed polygon, or `null` when there is none to draw. */
  band: [number, number][] | null;
  points: CurvePoint[];
  excluded: number;
}

export interface Curve {
  id: number;
  material_id: number;
  material_name: string;
  kind: CurveKind;
  kind_label: string;
  title: string;
  description: string | null;
  scale: CurveScale;
  available_scales: CurveScale[];
  x_axis: CurveAxis;
  y_axis: CurveAxis;
  parameter: CurveParameter | null;
  /** D-118: absent on an older response means `function`. */
  path_kind?: CurvePathKind;
  path_kind_label?: string;
  series: CurveSeries[];
  notes: string[];
  /** D-119; `null` or absent is "not declared". */
  strain_measure?: StrainMeasure | null;
  modulus_kind?: ModulusKind | null;
  source_id?: number;
  source_label: string;
  citation: string | null;
  data_quality: DataQuality;
  is_demo: boolean;
  is_own_record: boolean;
}

/**
 * What one series says at the asked x (TM4-b, D-110): the point the source
 * declared exactly there, or the written absence. Never interpolated.
 */
export interface CurveSeriesValue {
  series_id: number;
  label: string | null;
  conditions: string | null;
  parameter_value: number | null;
  parameter_original: number | null;
  parameter_original_unit: string | null;
  found: boolean;
  /** Position of the declared point in its series. */
  position: number | null;
  x_original: number | null;
  y: number | null;
  y_min: number | null;
  y_max: number | null;
  y_original: number | null;
  y_min_original: number | null;
  y_max_original: number | null;
  /** Written when `found` is false; the number is absent, never zero. */
  absence: string | null;
}

/** The value of a curve at a declared x, by the rule the backend states. */
export interface CurveValue {
  curve_id: number;
  material_id: number;
  title: string;
  /** The reading rule, in the backend's words. */
  rule: string;
  at: number;
  at_unit: string;
  at_unit_label: string;
  x_quantity_label: string;
  y_quantity_label: string;
  y_unit: string;
  y_unit_label: string;
  parameter_unit_label: string | null;
  found_count: number;
  series: CurveSeriesValue[];
  source_label: string;
  citation: string | null;
  is_demo: boolean;
}

// --- Changes between catalogue releases (D-108, TM7) ------------------------

/** What happened to one external record from the base to the target release. */
export type ReleaseRecordStatus = "novo" | "alterado" | "desativado" | "inalterado";

/** The nature of one field change, from the strongest to the weakest. */
export type ReleaseChangeKind =
  | "texto"
  | "ausencia"
  | "forma"
  | "valor"
  | "escrita_da_fonte"
  | "metadado";

/** The states a value can be in for one record of one release. */
export type ReleaseValueState =
  | "nao_cadastrado"
  | "ausente"
  | "escalar"
  | "faixa"
  | "rotulos";

/** Which table of the catalogue a record belongs to (TM7-c). */
export type ReleaseUniverse = "material" | "processo" | "modal" | "base";

export interface ReleaseUniverseCount {
  universe: ReleaseUniverse;
  label: string;
  count: number;
}

export interface CatalogRelease {
  slug: string;
  name: string;
  release: string | null;
  /** The catalogue the release belongs to; `null` = comparable with nothing. */
  lineage: string | null;
  license_label: string;
  provenance: string | null;
  source_sha256: string;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
  /** `null` for a release the importer never ran on (the demo seed). */
  imported_at: string | null;
  bundle_sha256: string | null;
  manifest_sha256: string | null;
  material_count: number;
  /** The release written just before this one in the same lineage. */
  previous_slug: string | null;
}

export interface ReleaseStatusCount {
  status: ReleaseRecordStatus;
  label: string;
  count: number;
}

export interface ReleaseClassCount {
  slug: string;
  name: string;
  count: number;
}

export interface ReleaseNumbers {
  value: number | null;
  min: number | null;
  max: number | null;
  typical: number | null;
  uncertainty: number | null;
  unit: string | null;
}

export interface ReleaseReadingNumbers extends ReleaseNumbers {
  unit_label: string;
}

export interface ReleaseValueSide {
  state: ReleaseValueState;
  state_label: string;
  /** As the source wrote it. */
  original: ReleaseNumbers | null;
  canonical: ReleaseNumbers | null;
  /** In the reading unit (D-70) — what the screen prints. */
  reading: ReleaseReadingNumbers | null;
  conversion_method: string | null;
  measurement_condition: string | null;
  /** Discrete process attributes: the labels of this side (empty otherwise). */
  labels: string[];
}

export interface ReleaseFieldChange {
  /**
   * `nome`, `classe`, `subclasse`, `descricao`, `gruid`, `ativo`,
   * `propriedade:<slug>`, `atributo:<slug>`, `modal:<campo>`,
   * `composicao:<elemento>` or `curva:<id>[:<aspecto>]`.
   */
  field: string;
  label: string;
  kind: ReleaseChangeKind;
  kind_label: string;
  before_text: string | null;
  after_text: string | null;
  property_slug: string | null;
  before: ReleaseValueSide | null;
  after: ReleaseValueSide | null;
  reading_unit: string | null;
  reading_unit_label: string | null;
  canonical_unit: string | null;
}

export interface ReleaseRecordSide {
  /** Id in the record's own table (material, process or transport mode). */
  record_id: number;
  /** The same id for a material; `null` for the other universes. */
  material_id: number | null;
  universe: ReleaseUniverse;
  name: string;
  class_slug: string;
  class_name: string;
  subclass: string | null;
  external_gruid: string | null;
  raw_record_sha256: string;
  is_active: boolean;
}

export interface ReleaseDiffItem {
  external_table: string;
  external_record_id: string;
  status: ReleaseRecordStatus;
  status_label: string;
  universe: ReleaseUniverse;
  universe_label: string;
  /** `null` on the side where the record does not exist. */
  base: ReleaseRecordSide | null;
  target: ReleaseRecordSide | null;
  raw_record_changed: boolean | null;
  change_count: number;
  changes: ReleaseFieldChange[];
}

export interface ReleaseDiff {
  base: CatalogRelease;
  target: CatalogRelease;
  lineage: string;
  is_demo: boolean;
  rule: string;
  /** Over the whole diff, every status with its count, zero included. */
  counts: ReleaseStatusCount[];
  total: number;
  classes: ReleaseClassCount[];
  /** Over the whole diff, every universe with its count, zero included. */
  universes: ReleaseUniverseCount[];
  filters: {
    tipo: ReleaseRecordStatus | null;
    classe: string | null;
    universo: ReleaseUniverse | null;
  };
  filtered_total: number;
  page: number;
  page_size: number;
  page_count: number;
  items: ReleaseDiffItem[];
}

/** Um verbete do glossário de propriedades (D-130b): conceitual, nunca numérico. */
export interface GlossaryEntry {
  slug: string;
  summary: string;
  definition: string;
  how_measured: string | null;
  reference: string | null;
  license: string;
  review_status: "rascunho" | "revisado";
  lang: string;
}

/**
 * Uma nota de família de materiais (D-151): o que a família é, por que se
 * comporta assim, onde se usa e o que conferir — conceitual, nunca numérica.
 */
export interface FamilyNoteEntry {
  slug: string;
  summary: string;
  /** Parágrafos curtos, na ordem de leitura. */
  body: string[];
  when_to_use: string[];
  watch_out: string[];
  reference: string | null;
  license: string;
  review_status: "rascunho" | "revisado";
  lang: string;
}

// --- Calculadora de expressões (D-191) ---------------------------------------

/** Universo de uma expressão: propriedades de material ou atributos de processo. */
export type ExpressionUniverse = "material" | "process";

/** Uma recusa, em português, com o trecho (0-based, em caracteres) a que se refere. */
export interface ExpressionIssue {
  message: string;
  start: number | null;
  end: number | null;
}

/**
 * Uma propriedade como a calculadora a mostra. `variable` é o nome da gramática
 * e fica nos bastidores; a tela mostra `name`, `symbol_latex` e a unidade.
 */
export interface ExpressionVariable {
  variable: string;
  slug: string;
  name: string;
  symbol: string | null;
  symbol_latex: string;
  unit: string | null;
  display_unit: string | null;
  /** Categoria da propriedade (`FISICA`, `MECANICA`…) ou `PROCESSO`. */
  category: string;
  description: string | null;
}

export interface ExpressionFunction {
  name: string;
  min_args: number;
  max_args: number;
  /** Rótulo da tecla ("√x", "ln"…). */
  label: string;
  latex: string;
  description: string;
}

export interface ExpressionConstant {
  name: string;
  latex: string;
  label: string;
  description: string;
}

export interface ExpressionPalette {
  universe: ExpressionUniverse;
  variables: ExpressionVariable[];
  functions: ExpressionFunction[];
  constants: ExpressionConstant[];
}

/** Árvore da expressão, já validada pelo backend. */
export type ExpressionTree =
  | { kind: "number"; value: number }
  | { kind: "constant"; name: string }
  | { kind: "variable"; name: string }
  | { kind: "unary"; op: string; operand: ExpressionTree }
  | { kind: "binary"; op: string; left: ExpressionTree; right: ExpressionTree }
  | { kind: "call"; function: string; args: ExpressionTree[] };

/**
 * O que uma expressão é, sem avaliá-la em material nenhum. Responde 200 mesmo
 * quando recusada (`valid` falso, `errors` preenchido).
 */
export interface ExpressionDescription {
  expression: string;
  valid: boolean;
  normalized: string | null;
  /** LaTeX com o nome amigável de cada propriedade. */
  latex: string | null;
  /** O mesmo LaTeX com os símbolos (E, ρ, σy). */
  latex_symbols: string | null;
  /** A leitura em texto simples: "√(Módulo de Young) / Densidade". */
  label: string | null;
  dimension: string | null;
  unit: string | null;
  is_multiplicative: boolean | null;
  variables: ExpressionVariable[];
  errors: ExpressionIssue[];
  tree: ExpressionTree | null;
}

// --- Projects with parts (D-257). In the API an "assembly": `Project` is the reader's container. ---

/** What a part is for. A fixing (a nail) is a part like any other, with a material and a mass. */
export type PartRole = "estrutural" | "fixacao" | "acabamento" | "outro";

/** A number or the reason there is none: never both, never neither. */
export interface AssemblyFigure {
  value: number | null;
  reason: string | null;
  /** Data quality of the catalogued value used; absent for the declared mass. */
  quality: string | null;
}

/** The sum over every part, or its refusal with the parts that block it. */
export interface AssemblyTotal {
  /** Set only when every part has the datum. */
  value: number | null;
  /** Sum of the parts that have the datum. */
  known_sum: number;
  known_parts: number;
  missing_parts: string[];
  /** In words where the unit system has none ("kg de CO₂"). */
  unit: string;
}

export interface AssemblyPart {
  id: number;
  position: number;
  name: string;
  role: PartRole;
  quantity: number;
  /** Kilograms per part, as declared; `null` is "not informed". */
  unit_mass: number | null;
  material: { id: number; name: string; class_name: string } | null;
  /** A material was chosen and can no longer be read. */
  material_unavailable: boolean;
  study: { id: number; name: string } | null;
  /** D-261: the load the part has to carry, as one of the solver's cases; `null` is none declared. */
  load_case: PartLoadCase | null;
  notes: string | null;
  mass: AssemblyFigure;
  material_cost: AssemblyFigure;
  embodied_energy: AssemblyFigure;
  carbon: AssemblyFigure;
}

/** A part's declared load case: the case, named as the solver names it, and the reader's numbers. */
export interface PartLoadCase {
  key: string;
  label: string;
  /** One value per design variable of the case, in that variable's canonical unit. */
  inputs: Record<string, number>;
  /** The case left the solver's catalogue: it cannot be tried. */
  unavailable: boolean;
}

export type AssemblyQuantity = "mass" | "material_cost" | "embodied_energy" | "carbon";

export interface AssemblyBrief {
  id: number;
  name: string;
  description: string | null;
  part_count: number;
  /** Parts with a material chosen. */
  chosen_count: number;
  updated_at: string;
}

export interface Assembly extends AssemblyBrief {
  created_at: string;
  parts: AssemblyPart[];
  totals: Record<AssemblyQuantity, AssemblyTotal>;
  /** What the sums cover, in the server's words. */
  scope_note: string;
  /** Why a cost carries no currency symbol (D-65), in the server's words. */
  monetary_unit_note: string;
}

export interface AssemblyPartInput {
  name: string;
  role?: PartRole;
  quantity?: number;
  unit_mass?: number | null;
  material_id?: number | null;
  study_id?: number | null;
  notes?: string | null;
  /** D-261: sent as `null`, the part goes back to having no load case. */
  load_case?: { key: string; inputs: Record<string, number> } | null;
}

/** Only the fields sent are changed; a nullable field sent as `null` is cleared. */
export type AssemblyPartPatch = Partial<AssemblyPartInput> & { position?: number };

// --- The tray (D-258): what the reader is carrying to the bench. A marker, never a number. ---

export type TrayCompartment = "material" | "fixacao" | "ferramenta";
export type TrayKind = "material" | "process" | "tool";

export interface TrayItem {
  id: number;
  kind: TrayKind;
  compartment: TrayCompartment;
  position: number;
  /** The material's or the process's id; `null` for a tool. */
  record_id: number | null;
  /** The tool's slug; `null` for a record. */
  tool: string | null;
  name: string;
  /** The record's class; `null` for a tool. */
  detail: string | null;
  /** Where the item opens; `null` when the record can no longer be read. */
  href: string | null;
  unavailable: boolean;
}

export interface TrayTool {
  slug: string;
  label: string;
  route: string;
}

export interface Tray {
  items: TrayItem[];
  /** Every calculator that can be carried: the list is the server's. */
  tools: TrayTool[];
  max_items: number;
}

/** One thing to put in the tray: exactly one of the three targets. */
export interface TrayItemInput {
  material_id?: number;
  process_id?: number;
  tool?: string;
  compartment?: TrayCompartment;
}

// --- the trial of a project (D-260) ---------------------------------------

export type TrialVerdict = "passa" | "falha" | "sem_dado";
/** A part's status: a verdict, or why it could not be tried at all. */
export type PartTrialStatus =
  | TrialVerdict
  | "sem_material"
  | "material_indisponivel"
  | "sem_estudo"
  | "sem_requisitos";

export interface TrialRequirement {
  label: string;
  verdict: TrialVerdict;
  verdict_label: string;
  /** A limit of the part's study, or its load case (D-261). */
  kind: "limite" | "carga";
  /** For a load case: the minimum mass the solver answers and the declared mass, in `unit`. */
  required_value: number | null;
  declared_value: number | null;
  unit: string | null;
  /** Why the verdict is "sem dado", in the server's words. */
  detail: string | null;
}

export interface PartTrial {
  part_id: number;
  name: string;
  status: PartTrialStatus;
  status_label: string;
  /** What to do about a part that could not be tried; null when it was. */
  reason: string | null;
  material_name: string | null;
  study: { id: number; name: string } | null;
  requirements: TrialRequirement[];
}

/** Each part against the requirements of its study. Nothing here is stored. */
export interface AssemblyTrial {
  assembly_id: number;
  /** True only when the project has parts and every one passes everything. */
  solved: boolean;
  verdict_label: string;
  summary: string;
  part_count: number;
  passed_count: number;
  failed_count: number;
  pending_count: number;
  parts: PartTrial[];
  method_note: string;
}

// --- Conversation agent (D-266) ------------------------------------------

export type AgentAdjustmentId = "sem-polimeros" | "so-metais" | "mais-barato" | "objetivo-custo";

/** `POST /api/ai/agent/turn`. The gesture decides the route, never a model. */
export interface AgentTurnRequest {
  text?: string;
  tool?: SuggestTool | null;
  context?: Record<string, unknown>;
  /** The conversation's plan, sent only to adjust or confirm it. */
  plan?: { text?: string; components: PlanComponentRunIn[] } | null;
  action?: AgentAdjustmentId | null;
  /** "Não é isso": skip the rules and ask the model. */
  force_model?: boolean;
  mode?: "project" | "single";
}

export interface AgentTurnResponse {
  route: "plan" | "adjust" | "suggest";
  answered_by: "model" | "rules";
  answered_line: string;
  template: string | null;
  notice: string | null;
  /** Sentences the server wrote from the run, never by a model. */
  lines: string[];
  can_ask_model: boolean;
  includes_demo: boolean;
  plan: ProjectPlan | null;
  suggestions: SuggestionsOut | null;
}
