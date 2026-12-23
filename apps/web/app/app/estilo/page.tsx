"use client";

import { PaneScaffold } from "@/components/layout/PaneScaffold";
import { ParamsPanel, ParamsResultLayout, ResultPanel } from "@/components/layout/ParamsResult";
import { useEffect, useState } from "react";
import { ptBR } from "@/lib/i18n";
import { M3Foundations } from "./M3Foundations";
import { M3ExpressiveSpecimens } from "./M3ExpressiveSpecimens";
import { WorkshopSpecimens } from "./WorkshopSpecimens";
import { F1Specimens } from "./F1Specimens";
import { MotionSpecimen } from "./MotionSpecimen";
import { paletteSeats } from "@/lib/design/palette";
import { SECTIONS, type SectionId } from "@/lib/design/sections";
import {
  Alert,
  FabMenu,
  LoadingIndicator,
  SplitButton,
  Badge,
  Bar,
  Breadcrumb,
  Button,
  ButtonLink,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  ChartSkeleton,
  SheetSkeleton,
  StatTile,
  TableSkeleton,
  CardBody,
  CardFooter,
  CardHeader,
  ChatLog,
  ChatMessage,
  Checkbox,
  CitationChip,
  ClassBadge,
  Combobox,
  DataQualityBadge,
  DataQualityLegend,
  DemoDataBadge,
  DensityToggle,
  Dialog,
  Disclosure,
  GuidedBlock,
  EmptyState,
  ErrorState,
  FileDrop,
  IconButton,
  Input,
  LoadingState,
  MenuButton,
  MenuItem,
  MissingValue,
  NumberInput,
  PageHeader,
  PanelHeader,
  RadioCard,
  PanelShell,
  ProvenancePopover,
  RemovableChip,
  RadioGroup,
  RadioOption,
  RichText,
  PropertyList,
  RowHeader,
  Section,
  Select,
  SelectOption,
  Skeleton,
  Stepper,
  TBody,
  THead,
  Table,
  DetailRow,
  DetailTh,
  TableScroll,
  Tabs,
  Td,
  Textarea,
  Th,
  ThemeToggle,
  ToggleChip,
  ToolTile,
  Tr,
  UploadList,
  type Provenance,
} from "@/components/ui";
import {
  IconArticle,
  IconAudio,
  IconBook,
  IconCards,
  IconDownload,
  IconEncyclopedia,
  IconFileText,
  IconFilter,
  IconGlobe,
  IconGrid,
  IconNote,
  IconPencil,
  IconQuiz,
  IconReport,
  IconPlus,
  IconStar,
  IconTable,
  IconTrash,
  IconVideo,
} from "@/components/ui/icons";

/**
 * Living documentation for the design system.
 *
 * Deliberately not linked from the main navigation: it is for whoever continues
 * this work, and for the monograph — the figures showing the interface language
 * are screenshots of this page, so they cannot go stale relative to the code.
 */

/** The source kinds of a notebook (D-92, D-97) and the glyph each wears. */
const SOURCE_KIND_GLYPHS = [
  ["arquivo", IconFileText],
  ["texto", IconNote],
  ["ficha", IconBook],
  ["estudo", IconFilter],
  ["site", IconGlobe],
  ["youtube", IconVideo],
  ["artigo", IconArticle],
  ["wikipedia", IconEncyclopedia],
] as const;

const SURFACES = [
  ["surface", "bg-surface"],
  ["surface-raised", "bg-surface-raised"],
  ["surface-sunken", "bg-surface-sunken"],
  ["edge", "bg-edge"],
  ["edge-strong", "bg-edge-strong"],
  ["ink", "bg-ink"],
  ["ink-muted", "bg-ink-muted"],
  ["ink-subtle", "bg-ink-subtle"],
] as const;

const RAIL_SURFACES = [
  ["rail", "bg-rail", "superfície escura da moldura"],
  ["rail-ink", "bg-rail-ink", "texto de alto contraste"],
  ["rail-ink-muted", "bg-rail-ink-muted", "rótulos secundários de navegação"],
  ["rail-ink-subtle", "bg-rail-ink-subtle", "ícones e atalhos de teclado"],
  ["rail-edge", "bg-rail-edge", "delimitadores e bordas"],
  ["rail-accent", "bg-rail-accent", "destaque da rota ativa"],
] as const;

/**
 * The shape scale (D-38), largest last.
 *
 * `seat` is the odd one out and is here so it stays honest: it is the radius of
 * a segment *inside* a `control`, and the only reason it is not simply `control`
 * is that concentric shapes at the same radius read as a printing error.
 * `panel` is the frame of an entire route (a screen's shell).
 */
// D-91: the radius names the role — dense cell, control, card, screen.
const RADII = [
  ["rounded-seat", "rounded-seat", "6 px · célula, chip denso"],
  ["rounded-control", "rounded-control", "10 px · campo, botão, poço"],
  ["rounded-card", "rounded-card", "16 px · cartão"],
  ["rounded-panel", "rounded-panel", "20 px · moldura da tela"],
  ["rounded-full", "rounded-full", "pílula"],
] as const;

// D-91: the type scale by role. Tailwind's numeric steps stay for what is
// sized by fit (a badge, a tick label).
const TYPE_ROLES = [
  ["text-display", "28/36 · bold", "Título de página"],
  ["text-title", "20/28 · semibold", "Título de seção"],
  ["text-heading", "17/24 · semibold", "Título de cartão"],
  ["text-body", "14/22", "Corpo de texto, tamanho padrão da interface."],
  ["text-support", "13/20", "Ajuda sob um campo ou título: o que preencher e por quê."],
  ["text-caption", "12/16", "Legenda, cabeçalho de coluna, rótulo de dado."],
] as const;

// D-91: every state of a button, side by side. `data-force-state` makes the
// real hover/focus/pressed rules apply without a pointer (see msds.css).
const BUTTON_STATES = [
  ["Repouso", undefined],
  ["Hover", "hover"],
  ["Foco", "focus"],
  ["Pressionado", "pressed"],
] as const;
const BUTTON_VARIANTS = [
  ["primary", "Primário", "A ação da tela. No máximo um visível."],
  ["secondary", "Secundário", "Alternativa real, ou o passo antes do primário."],
  ["ghost", "Fantasma", "Terciário: cancelar, limpar, carregar."],
  ["danger-quiet", "Perigo discreto", "Porta de entrada de uma exclusão, numa lista."],
  ["danger", "Perigo", "A confirmação da exclusão, dentro do diálogo."],
] as const;

const BRAND = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

const BRAND_CLASS: Record<(typeof BRAND)[number], string> = {
  50: "bg-brand-50",
  100: "bg-brand-100",
  200: "bg-brand-200",
  300: "bg-brand-300",
  400: "bg-brand-400",
  500: "bg-brand-500",
  600: "bg-brand-600",
  700: "bg-brand-700",
  800: "bg-brand-800",
  900: "bg-brand-900",
  950: "bg-brand-950",
};

const SEMANTIC = [
  ["success", "bg-success", "bg-success-soft text-success-fg"],
  ["warning", "bg-warning", "bg-warning-soft text-warning-fg"],
  ["danger", "bg-danger", "bg-danger-soft text-danger-fg"],
  ["info", "bg-info", "bg-info-soft text-info-fg"],
] as const;

const CLASS_NAMES = ["Metais", "Polímeros", "Cerâmicas", "Compósitos", "Elastômeros"];

const SAMPLE: Provenance = {
  quality: "IMPORTADO",
  isMissing: false,
  originalValue: 3.9,
  originalUnit: "g/cm**3",
  normalizedValue: 3900,
  canonicalUnit: "kg/m**3",
  conversionMethod: "pint:g/cm**3->kg/m**3",
  uncertainty: 0.05,
  valueMin: null,
  valueMax: null,
  valueTypical: null,
  measurementCondition: "23 °C",
  sourceLabel: "Ashby, Material Selection in Mechanical Design",
  notes: null,
};

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-8 w-8 shrink-0 rounded border border-edge ${className}`} />
      <code className="font-mono text-2xs text-ink-muted">{name}</code>
    </div>
  );
}

/** Marker shapes, drawn the way Plotly draws them, so the legend can be checked. */
function Marker({ symbol, color }: { symbol: string; color: string }) {
  const common = { fill: color, stroke: "rgb(0 0 0 / 0.25)", strokeWidth: 1 };
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
      {symbol === "circle" && <circle cx="10" cy="10" r="7" {...common} />}
      {symbol === "square" && <rect x="3" y="3" width="14" height="14" {...common} />}
      {symbol === "diamond" && <polygon points="10,2 18,10 10,18 2,10" {...common} />}
      {symbol === "triangle-up" && <polygon points="10,2 18,17 2,17" {...common} />}
      {symbol === "x" && (
        <path d="M4 4l12 12M16 4L4 16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      )}
      {symbol === "star" && (
        <polygon
          points="10,1 12.4,7.2 19,7.6 13.9,11.8 15.6,18.2 10,14.6 4.4,18.2 6.1,11.8 1,7.6 7.6,7.2"
          {...common}
        />
      )}
      {symbol === "hexagon" && (
        <polygon points="10,2 17,6 17,14 10,18 3,14 3,6" {...common} />
      )}
    </svg>
  );
}

/**
 * D-208: the style guide is open to every signed-in reader (D-202 had limited
 * it to the curator in production). It holds no data; it is documentation.
 */
export default function StyleGuidePage() {
  return <StyleGuide />;
}

function StyleGuide() {
  const [tab, setTab] = useState("tabela");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [view, setView] = useState<"table" | "cards">("table");
  const [step, setStep] = useState("restricoes");
  const [activeSection, setActiveSection] = useState<SectionId>("inicio");
  const seats = paletteSeats();

  useEffect(() => {
    document.documentElement.dataset.section = activeSection;
    return () => {
      document.documentElement.dataset.section = "inicio";
    };
  }, [activeSection]);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={ptBR.styleGuide.title}
        description={ptBR.styleGuide.subtitle}
        actions={<ThemeToggle />}
      />

      <Section title={ptBR.styleGuide.surfaces} headingLevel={2}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SURFACES.map(([name, cls]) => (
            <Swatch key={name} name={name} className={cls} />
          ))}
        </div>
      </Section>

      <Section
        title="Material 3: fundações"
        description="Papéis de cor derivados do matiz da rota, escala de forma, elevação, tipografia e camadas de estado (D-133). Aditivo: nenhum componente usa isto ainda."
        headingLevel={2}
      >
        <M3Foundations />
      </Section>

      <Section
        title="Superfícies de navegação (rail)"
        description="A barra de navegação é escura nos dois temas — isso a mantém como moldura permanente da aplicação, e faz o matiz da seção ativa saltar contra ela. O token --rail-accent aponta para o tom claro da rampa em cada tema."
        headingLevel={2}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {RAIL_SURFACES.map(([name, cls, desc]) => (
            <div key={name} className="flex items-center gap-2">
              <span className={`h-8 w-8 shrink-0 rounded border border-edge ${cls}`} />
              <div className="flex flex-col">
                <code className="font-mono text-2xs text-ink-muted">{name}</code>
                <span className="text-2xs text-ink-subtle">{desc}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-card border border-rail-edge/15 bg-rail p-4 text-rail-ink">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-control bg-rail-accent/15 font-mono text-caption font-bold text-rail-accent">
                MS
              </span>
              <div>
                <p className="text-caption font-semibold text-rail-ink">MaterialSelect AI</p>
                <p className="text-2xs text-rail-ink-muted">Moldura fixa de navegação</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-control bg-rail-accent/20 px-3 py-1 text-caption font-medium text-rail-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-rail-accent" />
                Rota ativa
              </span>
              <span className="inline-flex items-center rounded-control px-3 py-1 text-caption text-rail-ink-muted">
                Item inativo
              </span>
              <span className="font-mono text-2xs text-rail-ink-subtle">
                ⌘K
              </span>
            </div>
          </div>
        </div>
      </Section>

      <Section
        title="Paletas por rota (D-49)"
        description="Cada área do produto carrega seu próprio matiz no espaço oklch (croma e luminosidade compartilhados, variando apenas o ângulo). A rampa é invertida no tema escuro, de modo que bg-brand-50 e text-brand-700 continuam significando tom fraco e tinta legível nos dois temas sem recolorir componentes."
        headingLevel={2}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-caption font-medium text-ink-muted">Alternar matiz ativo da página:</span>
            {SECTIONS.map((sec) => (
              <ToggleChip
                key={sec.id}
                selected={activeSection === sec.id}
                onClick={() => setActiveSection(sec.id)}
              >
                {sec.label} ({sec.hue}{"°"})
              </ToggleChip>
            ))}
          </div>

          <div className="rounded-card border border-edge bg-surface-raised p-4">
            <p className="mb-3 text-caption font-medium text-ink-muted">
              Rampa ativa (seção <strong className="text-ink">{SECTIONS.find((s) => s.id === activeSection)?.label}</strong>{" · "}{SECTIONS.find((s) => s.id === activeSection)?.hue}{"°"}):
            </p>
            <div className="flex flex-wrap gap-2">
              {BRAND.map((shade) => (
                <div key={shade} className="flex flex-col items-center gap-1">
                  <span
                    className={`h-10 w-10 rounded border border-edge ${BRAND_CLASS[shade]}`}
                  />
                  <code className="font-mono text-2xs text-ink-subtle">{shade}</code>
                </div>
              ))}
              <div className="flex flex-col items-center gap-1">
                <span className="flex h-10 w-10 items-center justify-center rounded border border-edge bg-brand font-mono text-2xs font-bold text-brand-fg">
                  fg
                </span>
                <code className="font-mono text-2xs text-ink-subtle">accent</code>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map((sec) => (
              <div
                key={sec.id}
                data-section={sec.id}
                className="flex flex-col gap-3 rounded-card border border-edge bg-surface-raised p-4 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-body font-semibold text-ink">{sec.label}</span>
                    <span className="ml-2 font-mono text-2xs text-ink-muted">{sec.route}</span>
                  </div>
                  {/* `text-ink`, not `text-brand-700`: the card sets only the section's
                      light tokens on itself (the dark ones are scoped to `<html>`), so in
                      the dark theme brand-700 was #5d408a over #0f1116, 2.3:1 (D-235). */}
                  <span className="rounded-full border border-edge bg-surface-sunken px-2 py-0.5 font-mono text-2xs text-ink">
                    {sec.hue}{"°"}
                  </span>
                </div>

                <div className="flex gap-1 overflow-hidden rounded">
                  {BRAND.map((shade) => (
                    <span
                      key={shade}
                      className={`h-6 flex-1 ${BRAND_CLASS[shade]}`}
                      title={`${sec.label} ${shade}`}
                    />
                  ))}
                  <span
                    className="h-6 flex-1 bg-brand"
                    title={`${sec.label} accent`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-control bg-brand-50 px-2 py-1 text-2xs font-medium text-brand-700">
                    bg-brand-50 · text-brand-700
                  </span>
                  <span className="rounded-control bg-brand px-2 py-1 text-2xs font-medium text-brand-fg">
                    accent
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section
        title={ptBR.styleGuide.shape}
        description="O raio diz que tipo de coisa é (D-91): o cartão que agrupa trabalho é mais redondo que o controle dentro dele, e a célula de uma tabela densa é mais reta ainda. Dentro de um cartão não entra outro cartão — entra um poço (fundo, sem borda) ou uma subseção (espaço e um fio). O movimento é CSS puro — passe o ponteiro e pressione. Quem pede menos movimento no sistema operacional recebe a mesma mudança de estado, sem a animação."
        headingLevel={2}
      >
        <div className="flex flex-wrap items-end gap-4">
          {RADII.map(([name, cls, size]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <span className={`h-14 w-14 border border-edge-control bg-surface-sunken ${cls}`} />
              <code className="font-mono text-2xs text-ink-subtle">{name}</code>
              <span className="max-w-[8rem] text-center text-caption text-ink-subtle">{size}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="pressable grid h-14 w-28 place-items-center rounded-card border border-edge bg-surface-raised text-caption text-ink-muted shadow-card hover:shadow-lift">
            .pressable
          </span>
          <Button variant="primary">Botão primário</Button>
          <ToggleChip selected onClick={() => {}}>
            Filtro ativo
          </ToggleChip>
          <ToggleChip selected={false} onClick={() => {}}>
            Filtro inativo
          </ToggleChip>
        </div>
      </Section>

      <Section
        title="Molduras e cascas (PanelShell, PageHeader)"
        description="PanelShell delimita a moldura de uma rota completa com raio rounded-panel (20 px / 1,25 rem), distinguindo uma tela inteira de um simples cartão. PageHeader governa o cabeçalho h1, o eyebrow hierárquico com o nome da seção e o slot de ações de página."
        headingLevel={2}
      >
        <div className="rounded-panel border border-edge bg-surface-sunken p-4">
          <PanelShell className="border border-edge shadow-card">
            <div className="flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-edge-subtle pb-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-mono text-2xs uppercase tracking-eyebrow text-brand-700">
                    dados · catálogo
                  </span>
                  <p className="text-xl font-bold text-ink">Catálogo de materiais</p>
                  <p className="text-caption text-ink-muted">
                    Demonstração de casca canônica de rota com cabeçalho de página e ações.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="brand">ativo</Badge>
                  <Button size="sm" variant="primary" icon={<IconPlus />}>
                    Novo material
                  </Button>
                </div>
              </div>
              <div className="rounded-card border border-edge bg-surface-raised p-4 shadow-card">
                <p className="text-caption text-ink-muted">
                  Conteúdo interno da tela encapsulado em <code>PanelShell</code>, onde cartões e tabelas utilizam <code>rounded-card</code> (20 px) para criar hierarquia visual concêntrica clara.
                </p>
              </div>
            </div>
          </PanelShell>
        </div>
      </Section>

      <Section
        title="Barra de proporção (Bar)"
        description="Uma proporção desenhada que cresce a partir da origem (.grow-x) em puro CSS. Se o valor for nulo (null), a barra permanece sem preenchimento e acompanhada de texto — ausência nunca se converte em zero (D-24)."
        headingLevel={2}
      >
        <Card>
          <CardBody className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-medium text-ink">Pontuação alta (84%)</span>
                  <span className="font-mono tabular-nums text-ink-muted">0,84</span>
                </div>
                <Bar value={0.84} label="Pontuação 84%" />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-medium text-ink">Pontuação média (50%)</span>
                  <span className="font-mono tabular-nums text-ink-muted">0,50</span>
                </div>
                <Bar value={0.5} label="Pontuação 50%" />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-medium text-ink">Pontuação baixa (15%)</span>
                  <span className="font-mono tabular-nums text-ink-muted">0,15</span>
                </div>
                <Bar value={0.15} label="Pontuação 15%" />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-medium text-ink">Dado ausente (§1.3 / D-24)</span>
                  <span className="flex items-center gap-1 text-2xs text-ink-subtle">
                    <MissingValue /> ausente
                  </span>
                </div>
                <Bar value={null} label="Dado ausente" />
              </div>
            </div>

            <div className="border-t border-edge-subtle pt-3">
              <p className="mb-2 text-caption font-medium text-ink-muted">
                Barras com cores de classe (paleta Okabe–Ito) e entrada escalonada (delay):
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-caption">
                    <ClassBadge name="Metais" color={seats[0]?.color ?? "#0072B2"} />
                    <span className="font-mono tabular-nums text-ink-muted">75%</span>
                  </div>
                  <Bar value={0.75} color="bg-[#0072B2]" delay={40} label="Metais 75%" />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-caption">
                    <ClassBadge name="Polímeros" color={seats[1]?.color ?? "#E69F00"} />
                    <span className="font-mono tabular-nums text-ink-muted">60%</span>
                  </div>
                  <Bar value={0.6} color="bg-[#E69F00]" delay={80} label="Polímeros 60%" />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-caption">
                    <ClassBadge name="Cerâmicas" color={seats[2]?.color ?? "#009E73"} />
                    <span className="font-mono tabular-nums text-ink-muted">90%</span>
                  </div>
                  <Bar value={0.9} color="bg-[#009E73]" delay={120} label="Cerâmicas 90%" />
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </Section>

      <Section title={ptBR.styleGuide.semantics} headingLevel={2}>
        <div className="grid gap-3 sm:grid-cols-2">
          {SEMANTIC.map(([name, solid, soft]) => (
            <div key={name} className="flex items-center gap-3">
              <span className={`h-8 w-8 shrink-0 rounded ${solid}`} />
              <span className={`rounded-control px-2 py-1 text-caption ${soft}`}>
                {name} · texto sobre o fundo suave
              </span>
            </div>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Alert tone="info" title="Informação">
            Um aviso permanente, não descartável.
          </Alert>
          <Alert tone="warning" title="Atenção">
            Um aviso de atenção, também permanente.
          </Alert>
        </div>
      </Section>

      <Section
        title={ptBR.styleGuide.qualityScale}
        description="Rótulo, glifo e cor — nessa ordem de confiabilidade. A cor é o primeiro canal que um leitor perde."
        headingLevel={2}
      >
        <div className="flex flex-wrap items-center gap-2">
          <DataQualityBadge state="MEDIDO" />
          <DataQualityBadge state="IMPORTADO" />
          <DataQualityBadge state="CALCULADO" />
          <DataQualityBadge state="ESTIMADO" />
          <MissingValue />
          {/* D-265: o selo que o servidor liga por `includes_demo`. */}
          <DemoDataBadge includesDemo />
        </div>
        <Card>
          <CardBody>
            <DataQualityLegend />
          </CardBody>
        </Card>
        <p className="text-body text-ink-muted">
          Valor com proveniência:{" "}
          <ProvenancePopover provenance={SAMPLE}>
            <span className="tabular-nums font-medium">3,9 g/cm³</span>
          </ProvenancePopover>
        </p>
      </Section>

      <Section
        title={ptBR.styleGuide.classPalette}
        description={ptBR.styleGuide.classPaletteHint}
        headingLevel={2}
      >
        <div className="flex flex-wrap gap-4">
          {seats.map((seat, i) => (
            <div key={seat.color} className="flex flex-col items-center gap-1">
              <Marker symbol={seat.symbol} color={seat.color} />
              <ClassBadge name={CLASS_NAMES[i] ?? `Classe ${i + 1}`} color={seat.color} />
              <code className="font-mono text-2xs text-ink-subtle">{seat.color}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title={ptBR.styleGuide.typography}
        description="Seis papéis, cada um com tamanho e entrelinha fixos (D-91). A fonte mono fica só para números e expressões; o sobrescrito em caixa alta e espaçado pertence ao cabeçalho da página e a nenhum outro lugar."
        headingLevel={2}
      >
        <dl className="flex flex-col divide-y divide-line-divider">
          {TYPE_ROLES.map(([cls, metrics, sample]) => (
            <div key={cls} className="grid gap-1 py-2 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:items-baseline">
              <dt className="flex flex-col">
                <code className="font-mono text-caption text-ink-muted">{cls}</code>
                <span className="text-caption text-ink-subtle">{metrics}</span>
              </dt>
              <dd className={`${cls} text-ink`}>{sample}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-1">
          <p className="font-mono text-body text-ink">sqrt(modulo_young) / densidade</p>
          <p className="tabular-nums text-body text-ink">
            1,0 · 10,5 · 100,25 · 1000,5 — alinham em coluna
          </p>
        </div>
      </Section>

      <Section title={ptBR.styleGuide.buttons} headingLevel={2}>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Executar seleção</Button>
          <Button variant="secondary">Salvar estudo</Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="danger" icon={<IconTrash />}>
            Excluir
          </Button>
          <Button variant="link">Ver no mapa</Button>
        </div>
        <div className="scroll-x" tabIndex={0} role="region" aria-label="Estados dos botões">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <caption className="sr-only">Estados de cada variante de botão</caption>
            <thead>
              <tr className="text-caption text-ink-muted">
                <th scope="col" className="py-2 pr-3 font-semibold">Variante</th>
                {BUTTON_STATES.map(([label]) => (
                  <th key={label} scope="col" className="px-2 py-2 font-semibold">
                    {label}
                  </th>
                ))}
                <th scope="col" className="px-2 py-2 font-semibold">Desabilitado</th>
                <th scope="col" className="px-2 py-2 font-semibold">Carregando</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-divider">
              {BUTTON_VARIANTS.map(([variant, name, use]) => (
                <tr key={variant}>
                  <th scope="row" className="py-3 pr-3 align-middle">
                    <span className="block text-body font-semibold text-ink">{name}</span>
                    <span className="block max-w-[14rem] text-caption font-normal text-ink-subtle">
                      {use}
                    </span>
                  </th>
                  {BUTTON_STATES.map(([label, state]) => (
                    <td key={label} className="px-2 py-3 align-middle">
                      <Button size="sm" variant={variant} data-force-state={state} tabIndex={-1}>
                        {name}
                      </Button>
                    </td>
                  ))}
                  <td className="px-2 py-3 align-middle">
                    <Button size="sm" variant={variant} disabled>
                      {name}
                    </Button>
                  </td>
                  <td className="px-2 py-3 align-middle">
                    <Button size="sm" variant={variant} loading tabIndex={-1}>
                      {name}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" icon={<IconPlus />}>
            Adicionar restrição
          </Button>
          <MenuButton label="Exportar" icon={<IconDownload className="h-4 w-4" />}>
            <MenuItem onSelect={() => {}}>CSV</MenuItem>
            <MenuItem onSelect={() => {}}>XLSX</MenuItem>
            <MenuItem onSelect={() => {}} hint="Abre em nova aba, para imprimir ou salvar em PDF">
              HTML para impressão
            </MenuItem>
          </MenuButton>
          <Button variant="primary" loading>
            Executando
          </Button>
          <Button variant="primary" disabled>
            Indisponível
          </Button>
        </div>
        <ButtonGroup label="Visualização">
          <ButtonGroupItem
            selected={view === "table"}
            label="Tabela"
            icon={<IconTable className="h-3.5 w-3.5" />}
            onClick={() => setView("table")}
          />
          <ButtonGroupItem
            selected={view === "cards"}
            label="Cartões"
            icon={<IconGrid className="h-3.5 w-3.5" />}
            onClick={() => setView("cards")}
          />
        </ButtonGroup>
        <div className="flex flex-wrap gap-2">
          <Badge>neutro</Badge>
          <Badge tone="brand">marca</Badge>
          <Badge tone="success">válido</Badge>
          <Badge tone="warning">atenção</Badge>
          <Badge tone="danger">erro</Badge>
          <Badge tone="info">informação</Badge>
        </div>
      </Section>

      {/* The specimen strings below are written inline on purpose, and are the
          one place in the application where Portuguese sits outside lib/i18n.ts.
          They are not product copy: they are the content a primitive is shown
          holding, the way a type specimen needs words to be a specimen at all.
          Routing them through the dictionary would fill it with labels no user
          ever reads and would hide, from whoever reviews this page, that the
          screens themselves take every string from there. */}
      <Section
        title={ptBR.styleGuide.forms}
        headingLevel={2}
        info="A explicação de um título ou de um campo fica atrás do «i» (D-272): abre ao passar o ponteiro, no foco e no toque, e fecha com Esc. Erro, aviso e dado continuam escritos na tela."
      >
        <Card>
          <CardHeader title="Novo critério" info="Todos os campos são rotulados; a dica de cada um está no «i» ao lado do rótulo." />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nome do estudo"
              hint="Aparece na lista de estudos salvos"
              required
              placeholder="Viga leve para bicicleta"
            />
            <NumberInput label="Peso" hint="Renormalizado para somar 1" defaultValue={0.5} />
            <Select label="Propriedade" defaultValue="densidade">
              <SelectOption value="densidade">Densidade</SelectOption>
              <SelectOption value="modulo_young">Módulo de Young</SelectOption>
            </Select>
            <Input label="Valor" error="Informe um número." required defaultValue="abc" />
            <Textarea
              label="Observações"
              className="sm:col-span-2"
              placeholder="Contexto do estudo…"
            />
            <RadioGroup legend="Objetivo" className="sm:col-span-2">
              <RadioOption name="demo-goal" label="Maximizar" checked />
              <RadioOption name="demo-goal" label="Minimizar" />
            </RadioGroup>
            <Checkbox
              label="Incluir materiais inativos"
              hint="Mostra também os desativados"
              className="sm:col-span-2"
            />
          </CardBody>
          <CardFooter>
            <Button variant="ghost">Cancelar</Button>
            <Button variant="primary">Salvar</Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Etapas e abas" headingLevel={2}>
        <Stepper
          label="Etapas do estudo"
          current={step}
          onSelect={setStep}
          steps={[
            { id: "funcao", label: "1. Função", summary: "Viga leve de bicicleta" },
            { id: "objetivo", label: "2. Objetivo" },
            { id: "restricoes", label: "3. Limites" },
            {
              id: "resultados",
              label: "4. Resultados",
              blockedReason: "Execute a seleção para liberar.",
            },
          ]}
          statusOf={(s) => {
            if (s.id === step) return "current";
            if (s.id === "resultados") return "blocked";
            return s.id === "funcao" ? "done" : "upcoming";
          }}
        />
        <Tabs
          label="Visualização da comparação"
          value={tab}
          onChange={setTab}
          items={[
            { id: "tabela", label: "Tabela" },
            { id: "barras", label: "Barras" },
            { id: "radar", label: "Radar", meta: "3+" },
          ]}
          panelClassName="pt-3 text-body text-ink-muted"
        >
          Conteúdo da aba <strong className="font-medium text-ink">{tab}</strong>. O painel é
          filho do próprio componente: assim o <code className="font-mono">aria-controls</code> da
          aba não tem como apontar para um elemento que não existe.
        </Tabs>
      </Section>

      <Section title="Revelação progressiva e busca" headingLevel={2}>
        <GuidedDemo />
      </Section>

      <Section title="Trilha de navegação" headingLevel={2}>
        <div className="flex flex-col gap-3">
          <Breadcrumb
            items={[
              { label: "Catálogo", href: "/app/catalogo" },
              { label: "Metais", href: "/app/catalogo/metais" },
              { label: "Aços" },
            ]}
          />
          <p className="max-w-prose text-body text-ink-muted">
            O último passo é a página em que se está: sai como texto com{" "}
            <code className="font-mono">aria-current=&quot;page&quot;</code>, nunca como link,
            porque link de volta para a página atual anuncia um destino que não existe. A barra
            separadora é <code className="font-mono">aria-hidden</code> — sem isso um caminho de
            quatro níveis vira oito anúncios, e a ordem já está na lista.
          </p>
          {/* Uma raiz sozinha: um passo só continua sendo uma trilha válida.
              O `label` próprio não é enfeite — dois landmarks `nav` com o mesmo
              nome acessível na mesma página violam `landmark-unique`, e o
              teste de acessibilidade desta rota pega isso. Uma página real tem
              uma trilha só e fica com o nome padrão. */}
          <Breadcrumb items={[{ label: "Processos" }]} label="Trilha de exemplo, com um passo" />
        </div>
      </Section>

      <Section title="Layouts de dois painéis (M3)" headingLevel={2}>
        <div className="flex flex-col gap-4">
          <p className="max-w-prose text-body text-ink-muted">
            Lista e detalhe, e painel de apoio. Os painéis ficam lado a lado a partir de 840 px de
            largura do próprio bloco (não da janela, porque a barra lateral já ocupa a sua parte);
            abaixo disso, a lista e o detalhe aparecem um de cada vez e o apoio desce para baixo.
            Estreite a janela para ver.
          </p>
          <PaneScaffold
            layout="list-detail"
            primaryLabel="Exemplo: lista"
            secondaryLabel="Exemplo: detalhe"
            primary={<div className="well p-4 text-body">Lista de itens</div>}
            secondary={<div className="well p-4 text-body">O item aberto</div>}
          />
          <PaneScaffold
            layout="supporting-pane"
            primaryLabel="Exemplo: conteúdo principal"
            secondaryLabel="Exemplo: painel de apoio"
            primary={<div className="well p-4 text-body">O trabalho (cerca de dois terços)</div>}
            secondary={<div className="well p-4 text-body">O que ajuda a ler o trabalho</div>}
          />
          <p className="max-w-prose text-body text-ink-muted">
            Parâmetros e resultado (D-212): o que se digita à esquerda e a resposta do servidor à
            direita, a partir de 1200 px do bloco; abaixo disso o resultado desce para baixo.
          </p>
          <ParamsResultLayout>
            <ParamsPanel label="Exemplo: parâmetros">
              <div className="well p-4 text-body">Os campos da conta</div>
            </ParamsPanel>
            <ResultPanel label="Exemplo: resultado">
              <div className="well p-4 text-body">A tabela que o servidor devolveu</div>
            </ResultPanel>
          </ParamsResultLayout>
        </div>
      </Section>

      <Section title="M3 Expressive: botão dividido, menu do FAB e carregamento" headingLevel={2}>
        <div className="flex flex-col gap-5">
          <p className="max-w-prose text-body text-ink-muted">
            Tudo aqui se move nas molas expressivas do M3 (curva e duração da página de movimento),
            e para quando o sistema pede movimento reduzido. O grupo de botões acima, nos formulários,
            já é o grupo conectado: o escolhido arredonda inteiro.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <SplitButton
              onClick={() => {}}
              menuLabel="Mais opções de exportação"
              menu={
                <>
                  <MenuItem onSelect={() => {}}>XLSX</MenuItem>
                  <MenuItem onSelect={() => {}}>JSON</MenuItem>
                </>
              }
            >
              Exportar CSV
            </SplitButton>
            <LoadingIndicator label="Exemplo de carregamento" />
            <LoadingIndicator label="Exemplo de carregamento sobre conteúdo" contained />
            <FabMenu
              label="Novo"
              actions={[
                { label: "Estudo de seleção", onSelect: () => {} },
                { label: "Material próprio", onSelect: () => {} },
                { label: "Caderno", onSelect: () => {} },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section
        title="M3 Expressive: tipografia enfatizada, menu vertical e lista segmentada"
        description="O que a revisão de novembro de 2026 trouxe do m3.material.io (D-252b): os 15 estilos enfatizados, o menu vertical com item escolhido e a lista segmentada."
        headingLevel={2}
      >
        <M3ExpressiveSpecimens />
      </Section>

      <Section
        title="Ambiente Oficina: bancada, papel, gavetas e objetos"
        description="A mesma interface vestida como um local de trabalho (D-256): só as superfícies e os desenhos do trilho mudam. Nenhum número, cor de qualidade ou nome acessível é diferente."
        headingLevel={2}
      >
        <WorkshopSpecimens />
      </Section>

      <Section title="Movimento" headingLevel={2}>
        <MotionSpecimen />
      </Section>

      <Section title="Alternância de ícone" headingLevel={2}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <IconButton
              toggle
              selected={false}
              label="Favoritar"
              icon={<IconStar />}
              onClick={() => undefined}
            />
            <IconButton
              toggle
              selected
              label="Desfavoritar"
              className="text-accent"
              icon={<IconStar filled />}
              onClick={() => undefined}
            />
          </div>
          <p className="max-w-prose text-body text-ink-muted">
            Duas coisas dizem o estado, e são precisas as duas: o nome acessível diz o que o
            clique vai fazer, e o <code className="font-mono">aria-pressed</code> diz em que
            estado se está — quem ouve não deveria ter de inferir isso da troca do verbo. O
            atributo fica no próprio <code className="font-mono">&lt;button&gt;</code> nativo,
            onde o leitor de tela o lê. O contorno e a estrela cheia são a mesma
            forma no mesmo tamanho, para o que estiver ao lado não se deslocar a cada clique.
          </p>
        </div>
      </Section>

      <Section
        title={ptBR.styleGuide.tables}
        description="Cabeçalho em caixa normal, 12 px. A densidade é escolha do leitor e vale para todas as tabelas do app (D-91)."
        actions={<DensityToggle />}
        headingLevel={2}
      >
        <TableScroll label="Exemplo de classificação">
          <Table>
            <THead>
              <Tr>
                <Th>Material</Th>
                <Th>Classe</Th>
                <Th numeric>Densidade</Th>
                <Th numeric>Pontuação</Th>
                <Th>Qualidade</Th>
              </Tr>
            </THead>
            <TBody>
              <Tr>
                <RowHeader>Liga Alumínio Demo A</RowHeader>
                <Td>
                  <ClassBadge name="Metais" color={seats[0]?.color ?? "#0072B2"} />
                </Td>
                <Td numeric>2.700</Td>
                <Td numeric>0,84</Td>
                <Td>
                  <DataQualityBadge state="MEDIDO" />
                </Td>
              </Tr>
              <Tr>
                <RowHeader>Compósito Demo E</RowHeader>
                <Td>
                  <ClassBadge name="Compósitos" color={seats[3]?.color ?? "#CC79A7"} />
                </Td>
                <Td numeric>1.550</Td>
                <Td numeric>0,71</Td>
                <Td>
                  <DataQualityBadge state="ESTIMADO" />
                </Td>
              </Tr>
              <Tr>
                <RowHeader>Cerâmica Demo D</RowHeader>
                <Td>
                  <ClassBadge name="Cerâmicas" color={seats[2]?.color ?? "#009E73"} />
                </Td>
                <Td numeric>3.900</Td>
                <Td numeric>
                  <MissingValue />
                </Td>
                <Td>
                  <DataQualityBadge state="AUSENTE" />
                </Td>
              </Tr>
            </TBody>
          </Table>
        </TableScroll>

        {/* D-264: a linha de resultado guarda os números secundários. */}
        <p className="text-caption text-ink-muted">
          Tabela de resultado: quatro ou cinco colunas com a resposta, e o resto em “Detalhes”, por linha
          (`DetailRow`). Nada sai da página; a linha cuja decomposição é a própria resposta pode começar aberta.
        </p>
        <TableScroll label="Exemplo de resultado com detalhes">
          <Table>
            <THead>
              <Tr>
                <Th>#</Th>
                <Th>Processo</Th>
                <Th numeric>Total</Th>
                <DetailTh />
              </Tr>
            </THead>
            <TBody>
              {[
                { rank: 1, name: "Fundição em areia", total: "40,03", tooling: "12" },
                { rank: 2, name: "Usinagem", total: "58,10", tooling: "3" },
              ].map((row) => (
                <DetailRow
                  key={row.rank}
                  name={row.name}
                  columns={3}
                  defaultOpen={row.rank === 1}
                  details={<PropertyList dense items={[{ label: "Ferramental", value: row.tooling }]} />}
                >
                  <Td numeric>{row.rank}</Td>
                  <RowHeader>{row.name}</RowHeader>
                  <Td numeric>{row.total}</Td>
                </DetailRow>
              ))}
            </TBody>
          </Table>
        </TableScroll>
      </Section>

      {/* D-92: as primitivas dos Cadernos. */}
      <Section title="Conversa com fontes (Cadernos)" headingLevel={2}>
        <div className="grid gap-3 lg:grid-cols-2">
          <PanelShell className="border border-edge">
            <PanelHeader
              title="Conversa"
              headingId="estilo-conversa"
              expanded
              onToggle={() => {}}
              toggleLabel="Recolher Conversa"
              controls="estilo-conversa-corpo"
            />
            <div id="estilo-conversa-corpo" className="p-4">
              <ChatLog label="Exemplo de conversa" className="max-h-72">
                <ChatMessage from="user" author="Você">
                  Qual a densidade do aço carbono?
                </ChatMessage>
                <ChatMessage from="assistant" author="Caderno">
                  <RichText
                    text="Segundo as fontes, o **aço carbono** tem densidade de 7850 kg/m³."
                    trailing={
                      <CitationChip
                        number={1}
                        label="Trecho 1, de “Aula de aços”"
                        title="Aula de aços"
                        locator="Aços · página 2"
                      >
                        O aço carbono tem densidade de 7850 kg/m³ e módulo de 210 GPa.
                      </CitationChip>
                    }
                  />
                </ChatMessage>
              </ChatLog>
            </div>
          </PanelShell>
          <div className="flex flex-col gap-3">
            <FileDrop
              title="Arraste arquivos para cá"
              hint="PDF, DOCX, TXT ou Markdown."
              buttonLabel="Escolher arquivos"
              onFiles={() => {}}
            />
            <UploadList
              label="Envios de exemplo"
              statusLabels={{ sending: "Enviando", reading: "Lendo o texto", done: "Pronto", failed: "Falhou" }}
              items={[
                { key: "a", name: "apostila.pdf", progress: 0.6, status: "sending" },
                { key: "b", name: "resumo.docx", progress: 1, status: "done" },
              ]}
            />
            {/* D-97: um glifo por tipo de fonte, sempre ao lado do nome escrito. */}
            <ul aria-label="Tipos de fonte" className="well grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SOURCE_KIND_GLYPHS.map(([kind, Glyph]) => (
                <li key={kind} className="flex items-center gap-2 text-support text-ink">
                  <Glyph className="text-brand-700" />
                  {ptBR.notebooks.sourceKinds[kind]}
                </li>
              ))}
            </ul>
            {/* D-98: toda ferramenta do Estúdio está aberta. O estado indisponível
                continua documentado, num rótulo que nenhuma ferramenta real usa. */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <ToolTile icon={<IconAudio />} label="Resumo em Áudio" onClick={() => {}} />
              <ToolTile icon={<IconReport />} label="Relatórios" onClick={() => {}} />
              <ToolTile icon={<IconCards />} label="Cartões didáticos" onClick={() => {}} />
              <ToolTile
                icon={<IconQuiz />}
                label="Ferramenta de exemplo"
                badge="Indisponível"
                unavailable
                description="Exemplo do estado indisponível."
              />
            </div>
            {/* D-94: o cartão de modelo do "Criar …", com o lápis como ação. */}
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-body font-semibold text-ink">Modelo</legend>
              <RadioCard
                name="estilo-modelo"
                value="guia"
                checked
                onChange={() => {}}
                title="Guia de estudo"
                action={<IconButton size="sm" label="Editar o modelo “Guia de estudo”" icon={<IconPencil />} />}
              >
                <p className="text-support text-ink-muted">Conceitos-chave explicados.</p>
              </RadioCard>
              <RadioCard
                name="estilo-modelo"
                value="glossario"
                checked={false}
                onChange={() => {}}
                title="Glossário"
                action={<IconButton size="sm" label="Editar o modelo “Glossário”" icon={<IconPencil />} />}
              >
                <p className="text-support text-ink-muted">Os termos, definidos pelas fontes.</p>
              </RadioCard>
            </fieldset>
          </div>
        </div>
      </Section>

      {/* D-206: the F1 pieces. */}
      <F1Specimens />

      <Section title={ptBR.styleGuide.feedback} headingLevel={2}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardBody>
              <LoadingState />
              <div className="mt-2 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex flex-col gap-4">
              <TableSkeleton rows={3} />
              <SheetSkeleton tiles={2} />
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex flex-col gap-3">
              <ChartSkeleton />
              <div className="grid grid-cols-2 gap-3">
                <StatTile size="compact" label="Energia útil" value="42,5" unit="kWh" tone="highlight" />
                <StatTile size="compact" label="Massa do pack" value="310" unit="kg" />
              </div>
            </CardBody>
          </Card>
          <ErrorState description="O servidor não respondeu." onRetry={() => {}} />
          <EmptyState
            title="Nenhum candidato após os limites."
            description="Afrouxe um limiar ou remova um limite para ver candidatos."
            action={<Button variant="secondary">Rever restrições</Button>}
          />
          <Card>
            <CardBody className="space-y-2">
              <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                Abrir diálogo
              </Button>
              <Disclosure summary="Materiais fora do mapa (3)">
                <p className="text-body text-ink-muted">
                  Nenhum material é descartado em silêncio.
                </p>
              </Disclosure>
            </CardBody>
          </Card>
        </div>
      </Section>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Excluir estudo salvo"
        description="Esta ação não pode ser desfeita."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => setDialogOpen(false)}>
              Excluir
            </Button>
          </>
        }
      >
        <p className="text-body text-ink-muted">
          O foco entra no diálogo, não sai dele enquanto está aberto e volta ao botão que o abriu.
        </p>
      </Dialog>
    </div>
  );
}

/**
 * The D-85 primitives, live: one block at a time, "Alterar" to go back, a
 * search field instead of a long select, and advanced options that stay
 * collapsed until someone asks for them.
 */
function GuidedDemo() {
  const [indexDone, setIndexDone] = useState(false);
  const [property, setProperty] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [chosen, setChosen] = useState(["Aço 1020", "Alumina"]);
  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Materiais escolhidos" className="flex flex-wrap gap-2">
        {chosen.map((name) => (
          <li key={name}>
            <RemovableChip onRemove={() => setChosen(chosen.filter((c) => c !== name))}>
              {name}
            </RemovableChip>
          </li>
        ))}
      </ul>
      <GuidedBlock
        title="1. Índice de desempenho"
        state={indexDone ? "done" : "active"}
        summary="Viga leve e rígida — √E/ρ, maximizar"
        onEdit={() => setIndexDone(false)}
      >
        <p className="text-body text-ink-muted">Escolha um índice ou siga sem índice.</p>
        <Button className="mt-3" variant="primary" onClick={() => setIndexDone(true)}>
          Continuar: critérios e pesos
        </Button>
      </GuidedBlock>
      <GuidedBlock
        title="2. Critérios e pesos"
        state={indexDone ? "active" : "locked"}
        lockedReason="Confirme o índice acima para liberar este bloco."
      >
        <Combobox
          label="Propriedade"
          hint="Digite parte do nome: “modulo” encontra Módulo de Young."
          value={property}
          onChange={setProperty}
          options={[
            { value: "modulo_young", label: "Módulo de Young", description: "GPa" },
            { value: "densidade", label: "Densidade", description: "g/cm³" },
            { value: "limite_escoamento", label: "Limite de escoamento", description: "MPa" },
          ]}
        />
      </GuidedBlock>
      <Disclosure
        summary={ptBR.ui.advancedOptions}
        open={advancedOpen}
        onOpenChange={setAdvancedOpen}
      >
        <p className="text-body text-ink-muted">Método de ranking, normalização e AHP.</p>
      </Disclosure>
    </div>
  );
}
