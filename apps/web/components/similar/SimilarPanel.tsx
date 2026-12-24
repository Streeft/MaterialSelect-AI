"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { MaterialDetail, NearnessCriterion, Similar } from "@/lib/types";
import { findSimilar, listProperties } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { optionsAtLevel } from "@/lib/depth";
import { depthSelectorsText } from "@/lib/i18n-depth-selectors";
import { listForSelection, selectionHrefForMaterials } from "@/lib/selectionList";
import { useDepthLevel } from "@/components/DepthLevelPicker";
import {
  WEIGHT_OPTIONS,
  parsePropertyTolerances,
  parseSettings,
  parseTolerance,
  parseToleranceInput,
  requestSettings,
  requestTolerances,
  writePropertyTolerances,
  writeSettings,
  writeTolerance,
  type NearnessSettings,
} from "@/lib/similarSettings";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  Checkbox,
  EmptyState,
  ErrorState,
  InfoTip,
  Input,
  RowHeader,
  Section,
  Select,
  SelectOption,
  TBody,
  THead,
  Table,
  TableCaption,
  TableScroll,
  Td,
  Th,
  Tr,
} from "@/components/ui";

const t = ptBR.similar;

/**
 * The basis a sheet proposes when the reader has not chosen one.
 *
 * The *interface* may propose; the request must state. The server refuses an
 * empty basis on purpose, so that the catalogue's recording habits can never
 * choose the question silently — but a reader arriving at a datasheet should
 * not have to build one from nothing either, so the properties this material
 * actually carries are pre-ticked and visible as ticks, which is the difference
 * between a proposal and a default.
 */
function proposedBasis(material: MaterialDetail): string[] {
  return material.property_groups
    .flatMap((group) => group.properties)
    .filter((property) => !property.is_missing)
    .map((property) => property.property_slug);
}

function NamedList({
  title,
  hint,
  items,
}: {
  title: string;
  hint: string;
  items: string[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption font-medium text-ink">{title}</span>
      <span className="text-caption text-ink-muted">{hint}</span>
      <div className="flex flex-wrap gap-1">
        {items.map((label) => (
          <Badge key={label}>{label}</Badge>
        ))}
      </div>
    </div>
  );
}

/**
 * Find Similar for one material (P2).
 *
 * The answer always shows its basis, the records it could not place and why,
 * and the properties that turned out to separate nobody. Those three are not
 * diagnostics for a developer: a ranked list without them is a verdict, and the
 * point of the feature is that a reader can check it.
 */
export function SimilarPanel({
  material,
  unitChoices,
  embedded = false,
}: {
  material: MaterialDetail;
  /** The reader's units (D-70): they only print the tolerance bands. */
  unitChoices?: Record<string, string>;
  /**
   * D-214: inside a folded section of the sheet, which already has the heading,
   * the description and the anchor. Without it the panel is its own `Section`.
   */
  embedded?: boolean;
}) {
  const [basis, setBasis] = useState<string[]>(() => proposedBasis(material));
  const properties = useQuery({
    queryKey: ["properties"],
    queryFn: listProperties,
  });
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // The settings live in the URL (D-120), so the same link asks the same question.
  const settings = useMemo(() => parseSettings(params), [params]);
  // The tolerance lives in the URL too (D-155); the field keeps what is typed,
  // so "2," on the way to "2,5" is not wiped by a re-parse.
  const [toleranceText, setToleranceText] = useState(() => {
    const value = parseTolerance(params);
    return value === null ? "" : formatNumber(value);
  });
  const tolerance = parseToleranceInput(toleranceText);
  // Per-property tolerances (D-158): one text per basis property, read from
  // the URL once, so a half-typed "1," is not wiped by a re-parse either.
  const [propertyToleranceText, setPropertyToleranceText] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      Object.entries(parsePropertyTolerances(params)).map(([slug, value]) => [
        slug,
        formatNumber(value),
      ]),
    ),
  );
  const propertyTolerance = (slug: string) =>
    parseToleranceInput(propertyToleranceText[slug] ?? "");
  const propertyTolerances: Record<string, number> = {};
  for (const slug of basis) {
    const value = propertyTolerance(slug);
    if (typeof value === "number") propertyTolerances[slug] = value;
  }
  const sentTolerances = requestTolerances(propertyTolerances, basis);
  const propertyToleranceInvalid = basis.some(
    (slug) => propertyTolerance(slug) === "invalid",
  );

  function updateSettings(next: NearnessSettings) {
    const query = writeSettings(
      new URLSearchParams(params.toString()),
      next,
      basis,
    ).toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function changeTolerance(text: string) {
    setToleranceText(text);
    const value = parseToleranceInput(text);
    // An invalid entry is reported in the field and never written to the link.
    if (value === "invalid") return;
    const query = writeTolerance(
      new URLSearchParams(params.toString()),
      value,
    ).toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function changePropertyTolerance(slug: string, text: string) {
    setPropertyToleranceText((current) => ({ ...current, [slug]: text }));
    const value = parseToleranceInput(text);
    // Same rule as the global field: an invalid entry stays in the field, with
    // its error written, and never reaches the link.
    if (value === "invalid") return;
    const next = parsePropertyTolerances(params);
    if (value === null) delete next[slug];
    else next[slug] = value;
    const query = writePropertyTolerances(
      new URLSearchParams(params.toString()),
      next,
    ).toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function setWeight(slug: string, weight: number) {
    updateSettings({
      ...settings,
      weights: { ...settings.weights, [slug]: weight },
    });
  }

  function setCriterion(slug: string, criterion: NearnessCriterion) {
    updateSettings({
      ...settings,
      criteria: { ...settings.criteria, [slug]: criterion },
    });
  }

  const search = useMutation<Similar, Error>({
    mutationFn: () =>
      findSimilar(
        material.id,
        {
          property_slugs: basis,
          limit: 10,
          ...requestSettings(settings, basis),
          ...(typeof tolerance === "number"
            ? { tolerance_pct: tolerance }
            : {}),
          // Sent only when there is one, so a request without per-property
          // tolerances is the request before D-158, key for key.
          ...(Object.keys(sentTolerances).length > 0
            ? { tolerances: sentTolerances }
            : {}),
        },
        unitChoices,
      ),
  });

  const nameOf = (slug: string) =>
    properties.data?.find((property) => property.slug === slug)?.name ?? slug;

  function toggle(slug: string) {
    setBasis((current) =>
      current.includes(slug)
        ? current.filter((s) => s !== slug)
        : [...current, slug],
    );
  }

  // D-165: the level trims the bases on offer, never one already chosen.
  const depthLevel = useDepthLevel();
  const offeredProperties = optionsAtLevel(properties.data ?? [], depthLevel, basis);

  const result = search.data;

  const body = (
      <Card>
        <CardBody className="flex flex-col gap-4">
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="text-body font-medium text-ink">
              {t.basisLabel}
            </legend>
            {/* The picker itself is on the sheet above; here the level only says
                what it did to this list, so "not offered" is never read as "absent". */}
            {offeredProperties.length < (properties.data ?? []).length && (
              <p className="text-support text-ink-muted">
                {depthSelectorsText.count(
                  depthLevel,
                  offeredProperties.length,
                  (properties.data ?? []).length,
                  depthSelectorsText.whereSimilar,
                )}{" "}
                {ptBR.depth.notMissing}
              </p>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {offeredProperties.map((property) => (
                <Checkbox
                  key={property.slug}
                  label={property.name}
                  checked={basis.includes(property.slug)}
                  onChange={() => toggle(property.slug)}
                />
              ))}
            </div>
          </fieldset>

          {basis.length > 0 && (
            // `min-w-0`: a fieldset is `min-inline-size: min-content` by default
            // and would grow past its column instead of letting the rows wrap.
            <fieldset className="well flex min-w-0 flex-col gap-3">
              <legend className="text-body font-medium text-ink">
                <span className="inline-flex items-center gap-1">
                  {t.settingsTitle}
                  <InfoTip label={t.settingsTitle} className="-my-1">
                    <span className="block">{t.settingsHint}</span>
                    <span className="mt-1 block">{t.propertyToleranceHint}</span>
                  </InfoTip>
                </span>
              </legend>
              {/* Text with a decimal keypad, not type="number": a pt-BR reader
                  types "2,5", and a number input drops what it cannot parse. */}
              <Input
                label={t.toleranceLabel}
                hint={tolerance === "invalid" ? undefined : t.toleranceHint}
                error={tolerance === "invalid" ? t.toleranceInvalid : undefined}
                className="max-w-xs tabular-nums"
                inputMode="decimal"
                value={toleranceText}
                onChange={(event) => changeTolerance(event.target.value)}
              />
              <div className="similar-weights flex flex-col gap-3">
                {basis.map((slug) => {
                  const name = nameOf(slug);
                  const own = propertyTolerance(slug);
                  return (
                    <div
                      key={slug}
                      className="similar-weight-row"
                    >
                      <span className="text-body text-ink">{name}</span>
                      <Select
                        label={t.weightLabel(name)}
                        value={String(settings.weights[slug] ?? 1)}
                        onChange={(event) =>
                          setWeight(slug, Number(event.target.value))
                        }
                      >
                        {WEIGHT_OPTIONS.map((weight) => (
                          <SelectOption key={weight} value={String(weight)}>
                            {t.weightOption(formatNumber(weight))}
                          </SelectOption>
                        ))}
                      </Select>
                      <Select
                        label={t.criterionLabel(name)}
                        value={settings.criteria[slug] ?? "both"}
                        onChange={(event) =>
                          setCriterion(
                            slug,
                            event.target.value as NearnessCriterion,
                          )
                        }
                      >
                        <SelectOption value="both">
                          {t.criterionBoth}
                        </SelectOption>
                        <SelectOption value="at_most">
                          {t.criterionAtMost}
                        </SelectOption>
                        <SelectOption value="at_least">
                          {t.criterionAtLeast}
                        </SelectOption>
                      </Select>
                      {/* Text with a decimal keypad, like the global field. */}
                      <Input
                        label={t.propertyToleranceLabel(name)}
                        error={
                          own === "invalid"
                            ? t.propertyToleranceInvalid(name)
                            : undefined
                        }
                        className="tabular-nums"
                        inputMode="decimal"
                        value={propertyToleranceText[slug] ?? ""}
                        onChange={(event) =>
                          changePropertyTolerance(slug, event.target.value)
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="flex items-center gap-3">
            <Button
              size="sm"
              disabled={
                basis.length === 0 ||
                search.isPending ||
                tolerance === "invalid" ||
                propertyToleranceInvalid
              }
              onClick={() => search.mutate()}
            >
              {search.isPending ? t.loading : t.search}
            </Button>
            {/* Written, not a disabled button with no explanation (D-24). */}
            {basis.length === 0 && (
              <span className="text-caption text-ink-muted">{t.basisEmpty}</span>
            )}
          </div>

          {search.isError && <ErrorState error={search.error} onRetry={() => search.mutate()} />}

          {result && (
            <div className="flex flex-col gap-4">
              <NamedList
                title={t.basisUsed}
                hint={t.distanceHint}
                items={result.basis_labels}
              />

              {result.tolerance_bands.length > 0 && (
                <ToleranceSummary result={result} />
              )}

              {result.neighbours.length > 0 && (
                <OpenAsStudy result={result} />
              )}

              {result.neighbours.length === 0 ? (
                <EmptyState title={t.empty} description={t.excludedHint} />
              ) : (
                <ol className="flex flex-col gap-2">
                  {result.neighbours.map((neighbour) => (
                    <li key={neighbour.record_id}>
                      <Card>
                        <CardBody className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="text-caption text-ink-muted">
                                {neighbour.rank}.
                              </span>
                              <Link
                                href={`/app/materiais/${neighbour.record_id}`}
                                className="text-[0.9375rem] font-semibold text-brand-700"
                              >
                                {neighbour.name}
                              </Link>
                              {neighbour.is_own_record && (
                                <Badge tone="info">
                                  {ptBR.myRecords.ownBadge}
                                </Badge>
                              )}
                            </span>
                            <span className="text-caption text-ink-muted">
                              {t.distance}: {formatNumber(neighbour.distance)}
                            </span>
                          </div>
                          {neighbour.tolerance_matches !== null && (
                            <span className="text-caption text-ink">
                              {t.toleranceSummary(
                                neighbour.tolerance_matches,
                                applicableCount(result),
                              )}
                            </span>
                          )}
                          {/* Why this position: each property's weighted share (D-120). */}
                          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
                            <dt className="sr-only">{t.contributionsTitle}</dt>
                            {result.basis.map((slug, index) => {
                              const share = neighbour.contributions[slug];
                              // Every neighbour carries the whole basis; a missing
                              // entry is skipped, never drawn as 0 (D-24).
                              if (share === undefined) return null;
                              return (
                                <dd key={slug}>
                                  {result.basis_labels[index] ?? slug}:{" "}
                                  {formatNumber(share)}
                                  {neighbour.satisfied.includes(slug) && (
                                    <>
                                      {" "}
                                      <Badge tone="success">
                                        {t.satisfiedTag}
                                      </Badge>
                                    </>
                                  )}
                                  {neighbour.within_tolerance.includes(
                                    slug,
                                  ) && (
                                    <>
                                      {" "}
                                      <Badge tone="success">
                                        {t.toleranceInside}
                                      </Badge>
                                    </>
                                  )}
                                </dd>
                              );
                            })}
                          </dl>
                        </CardBody>
                      </Card>
                    </li>
                  ))}
                </ol>
              )}

              <NamedList
                title={t.degenerateTitle}
                hint={t.degenerateHint}
                items={result.degenerate_labels}
              />
              <NamedList
                title={t.linearTitle}
                hint={t.linearHint}
                items={result.linear_fallback_labels}
              />

              {result.excluded.length > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-medium text-ink">
                    {t.excludedTitle}
                  </span>
                  <span className="text-caption text-ink-muted">
                    {t.excludedHint}
                  </span>
                  <ul className="flex flex-col gap-1">
                    {result.excluded.map((item) => (
                      <li
                        key={item.record_id}
                        className="text-caption text-ink-muted"
                      >
                        {item.name} — {t.excludedMissing}{" "}
                        {item.missing_labels.join(", ")}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {!result && !search.isPending && (
            <Alert tone="info">{t.distanceHint}</Alert>
          )}
        </CardBody>
      </Card>
  );

  return embedded ? (
    body
  ) : (
    <Section id="semelhantes" title={t.title} info={t.hint}>
      {body}
    </Section>
  );
}

/**
 * FL-a (D-305): the answer handed to the Selection as a list stage (D-232), with
 * the reference first, so the study compares it against its neighbours. The
 * study keeps the list, not the similarity question that produced it.
 */
function OpenAsStudy({ result }: { result: Similar }) {
  const ids = listForSelection([
    result.reference_id,
    ...result.neighbours.map((neighbour) => neighbour.record_id),
  ]).ids;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ButtonLink size="sm" variant="secondary" href={selectionHrefForMaterials(ids)}>
        {t.openAsStudy}
      </ButtonLink>
      <span className="text-caption text-ink-muted">{t.openAsStudyHint(ids.length)}</span>
    </div>
  );
}

/** Basis properties that got a band: the denominator of "x de N". */
function applicableCount(result: Similar): number {
  return result.tolerance_bands.filter((band) => band.applicable).length;
}

/**
 * The bands that ran and, as a table, who falls inside each one (D-155).
 *
 * Every state is written — "Dentro da faixa", "Fora da faixa", "Sem faixa" —
 * never a colour alone, and the table is the textual source of the badges on
 * the cards (D-31). A record without a value never reaches this table: it was
 * excluded before any band was read, and the exclusion list says why (D-24).
 */
function ToleranceSummary({ result }: { result: Similar }) {
  // Basis properties with no band at all — neither the global tolerance nor
  // their own (D-158). Not "Sem faixa": nobody asked, and that is written too.
  const banded = new Set(result.tolerance_bands.map((band) => band.slug));
  const unasked = result.basis
    .map((slug, index) => ({ slug, label: result.basis_labels[index] ?? slug }))
    .filter(({ slug }) => !banded.has(slug));
  return (
    <div className="subsection flex flex-col gap-2">
      <span className="text-caption font-medium text-ink">
        {result.tolerance_pct !== null
          ? t.toleranceTitle(formatNumber(result.tolerance_pct))
          : t.toleranceTitlePerProperty}
      </span>
      <ul className="flex flex-col gap-1 text-caption text-ink-muted">
        {result.tolerance_bands.map((band) => (
          <li key={band.slug}>
            {t.toleranceBandLabel(band.label, formatNumber(band.tolerance_pct))}:{" "}
            {band.applicable && band.low !== null && band.high !== null
              ? t.toleranceBand(
                  formatNumber(band.low),
                  formatNumber(band.high),
                  band.unit,
                )
              : t.toleranceNotApplicable}
          </li>
        ))}
        {unasked.length > 0 && (
          <li>
            {t.toleranceNoneAsked}{" "}
            {unasked.map(({ label }) => label).join(", ")}
          </li>
        )}
      </ul>
      {result.neighbours.length > 0 && (
        <TableScroll label={t.toleranceTableCaption}>
          <Table>
            <TableCaption>{t.toleranceTableCaption}</TableCaption>
            <THead>
              <Tr>
                <Th>{t.toleranceMaterialHeader}</Th>
                {result.tolerance_bands.map((band) => (
                  <Th key={band.slug}>
                    {t.toleranceBandLabel(
                      band.label,
                      formatNumber(band.tolerance_pct),
                    )}
                  </Th>
                ))}
                <Th>{t.toleranceMatchesHeader}</Th>
              </Tr>
            </THead>
            <TBody>
              {result.neighbours.map((neighbour) => (
                <Tr key={neighbour.record_id}>
                  <RowHeader>{neighbour.name}</RowHeader>
                  {result.tolerance_bands.map((band) => (
                    <Td key={band.slug}>
                      {!band.applicable ? (
                        t.toleranceNoBand
                      ) : neighbour.within_tolerance.includes(band.slug) ? (
                        <Badge tone="success">{t.toleranceInside}</Badge>
                      ) : (
                        t.toleranceOutside
                      )}
                    </Td>
                  ))}
                  <Td numeric>
                    {neighbour.tolerance_matches === null
                      ? t.toleranceNoBand
                      : t.toleranceMatches(
                          neighbour.tolerance_matches,
                          applicableCount(result),
                        )}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </TableScroll>
      )}
    </div>
  );
}
