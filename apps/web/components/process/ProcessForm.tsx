"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createProcess, listMaterials, updateProcess } from "@/lib/api";
import { describeApiError } from "@/lib/errors";
import { dimensionName } from "@/lib/format";
import { ptBR } from "@/lib/i18n";
import { processoText as t } from "@/lib/i18n-processo";
import {
  draftErrors,
  draftsOf,
  toProcessValues,
  type AttributeDraft,
  type AttributeErrors,
} from "@/lib/processForm";
import type { DataQuality, ProcessAttribute, ProcessClass, ProcessDetail } from "@/lib/types";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Combobox,
  Fieldset,
  Input,
  RemovableChip,
  Select,
  SelectOption,
  Textarea,
} from "@/components/ui";
import { refreshProcesses } from "./refreshProcesses";

const QUALITIES: DataQuality[] = ["MEDIDO", "IMPORTADO", "CALCULADO", "ESTIMADO"];

/** "Conformação › Forjamento": the families in tree order, each naming its path. */
export function familyOptions(classes: ProcessClass[]): { id: number; label: string }[] {
  const byId = new Map(classes.map((c) => [c.id, c]));
  const path = (c: ProcessClass, seen: Set<number>): string => {
    const parent = c.parent_id === null ? undefined : byId.get(c.parent_id);
    return parent && !seen.has(parent.id)
      ? `${path(parent, new Set(seen).add(parent.id))} › ${c.name}`
      : c.name;
  };
  return classes
    .map((c) => ({ id: c.id, label: path(c, new Set([c.id])) }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

/** The form of an own process (D-320): created here, or opened over one to edit. */
export function ProcessForm({
  classes,
  attributes,
  initial,
}: {
  classes: ProcessClass[];
  attributes: ProcessAttribute[];
  initial?: ProcessDetail;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const [name, setName] = useState(initial?.name ?? "");
  const [classId, setClassId] = useState(initial ? String(initial.class_id) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [drafts, setDrafts] = useState(() => draftsOf(attributes, initial));
  const [linked, setLinked] = useState(() => initial?.materials ?? []);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const materials = useQuery({ queryKey: ["materials", ""], queryFn: () => listMaterials() });
  const families = useMemo(() => familyOptions(classes), [classes]);
  const materialOptions = useMemo(() => {
    const taken = new Set(linked.map((m) => m.id));
    return (materials.data ?? [])
      .filter((m) => !taken.has(m.id))
      .map((m) => ({ value: String(m.id), label: m.name, description: m.class_name }));
  }, [materials.data, linked]);

  const patch = (slug: string, change: Partial<AttributeDraft>) =>
    setDrafts((all) => {
      const current = all[slug];
      return current ? { ...all, [slug]: { ...current, ...change } } : all;
    });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const invalid = attributes.some((a) => {
      const draft = drafts[a.slug];
      return draft !== undefined && Object.keys(draftErrors(a, draft)).length > 0;
    });
    if (invalid || name.trim() === "" || classId === "") {
      setError(t.hasErrors);
      return;
    }
    setError(null);
    setSaving(true);
    const payload = {
      name: name.trim(),
      class_id: Number(classId),
      description: description.trim() || null,
      values: toProcessValues(attributes, drafts),
      material_ids: linked.map((m) => m.id),
    };
    try {
      const saved = initial
        ? await updateProcess(initial.slug, payload)
        : await createProcess(payload);
      refreshProcesses(client);
      client.setQueryData(["process", saved.slug], saved);
      router.push(`/app/processos/${saved.slug}`);
    } catch (err) {
      setError(describeApiError(err, t.saveError));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Alert tone="info">{t.formNotice}</Alert>
      <Card>
        <CardHeader title={t.identification} headingLevel={2} />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.name}
            required
            maxLength={200}
            value={name}
            error={submitted && name.trim() === "" ? t.required : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label={t.family}
            required
            value={classId}
            error={submitted && classId === "" ? t.required : undefined}
            onChange={(e) => setClassId(e.target.value)}
          >
            <SelectOption value="">{t.selectFamily}</SelectOption>
            {families.map((f) => (
              <SelectOption key={f.id} value={String(f.id)}>
                {f.label}
              </SelectOption>
            ))}
          </Select>
          <Textarea
            label={t.description}
            className="sm:col-span-2"
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t.attributes} headingLevel={2} />
        <CardBody className="space-y-3">
          <p className="text-body text-ink-muted">{t.attributesInfo}</p>
          <p className="text-body text-ink-muted">{t.missingInfo}</p>
          {attributes.map((attribute) => {
            const draft = drafts[attribute.slug];
            return draft ? (
              <AttributeFields
                key={attribute.slug}
                attribute={attribute}
                draft={draft}
                errors={submitted ? draftErrors(attribute, draft) : {}}
                onChange={(change) => patch(attribute.slug, change)}
              />
            ) : null;
          })}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t.materials} headingLevel={2} />
        <CardBody className="space-y-3">
          <p className="text-body text-ink-muted">{t.materialsInfo}</p>
          <Combobox
            label={t.addMaterial}
            clearOnSelect
            value=""
            options={materialOptions}
            onChange={(value) => {
              const chosen = materials.data?.find((m) => String(m.id) === value);
              if (chosen) setLinked((all) => [...all, { id: chosen.id, name: chosen.name }]);
            }}
          />
          {linked.length === 0 ? (
            <p className="text-body text-ink-muted">{t.noMaterials}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {linked.map((m) => (
                <RemovableChip
                  key={m.id}
                  onRemove={() => setLinked((all) => all.filter((x) => x.id !== m.id))}
                >
                  {m.name}
                </RemovableChip>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {error && (
        <Alert tone="danger" role="alert">
          {error}
        </Alert>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" loading={saving}>
          {saving ? ptBR.actions.saving : ptBR.actions.save}
        </Button>
        <Button variant="secondary" onClick={() => router.back()}>
          {ptBR.actions.cancel}
        </Button>
      </div>
    </form>
  );
}

/** One attribute. The fields are the ones its kind has; the reader never picks the kind. */
function AttributeFields({
  attribute,
  draft,
  errors,
  onChange,
}: {
  attribute: ProcessAttribute;
  draft: AttributeDraft;
  errors: AttributeErrors;
  onChange: (change: Partial<AttributeDraft>) => void;
}) {
  const field = (key: "value" | "min" | "max" | "typical" | "uncertainty", label: string) => (
    <Input
      label={label}
      inputMode="decimal"
      value={draft[key]}
      error={errors[key]}
      onChange={(e) => onChange({ [key]: e.target.value })}
    />
  );
  // The stored unit stays choosable even if the catalogue no longer lists it.
  const units = [...new Set([...attribute.accepted_units, draft.unit].filter(Boolean))];
  const discrete = attribute.kind === "DISCRETO";

  return (
    <div className="rounded-control border border-edge p-3">
      <Fieldset legend={attribute.name}>
        <Checkbox
          label={t.missing}
          checked={draft.missing}
          onChange={(e) => onChange({ missing: e.target.checked })}
        />
        {draft.missing ? null : discrete ? (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {attribute.allowed_labels.map((label) => (
              <Checkbox
                key={label}
                label={label}
                checked={draft.labels.includes(label)}
                onChange={(e) =>
                  onChange({
                    labels: e.target.checked
                      ? [...draft.labels, label]
                      : draft.labels.filter((l) => l !== label),
                  })
                }
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-5">
            {attribute.kind === "ENVELOPE" ? (
              <>
                {field("min", t.min)}
                {field("max", t.max)}
                {field("typical", t.typical)}
              </>
            ) : (
              field("value", t.value)
            )}
            <Select
              label={t.unit}
              value={draft.unit}
              error={errors.unit}
              onChange={(e) => onChange({ unit: e.target.value })}
            >
              {units.map((u) => (
                <SelectOption key={u} value={u}>
                  {dimensionName(u)}
                </SelectOption>
              ))}
            </Select>
            {field("uncertainty", t.uncertainty)}
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-4">
          <Input
            label={t.source}
            maxLength={160}
            value={draft.source}
            onChange={(e) => onChange({ source: e.target.value })}
          />
          <Select
            label={t.quality}
            value={draft.quality}
            onChange={(e) => onChange({ quality: e.target.value as DataQuality })}
          >
            {QUALITIES.map((q) => (
              <SelectOption key={q} value={q}>
                {ptBR.quality[q]}
              </SelectOption>
            ))}
          </Select>
          <Input
            label={t.condition}
            maxLength={200}
            value={draft.condition}
            onChange={(e) => onChange({ condition: e.target.value })}
          />
          <Input
            label={t.notes}
            maxLength={500}
            value={draft.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
          />
        </div>
      </Fieldset>
    </div>
  );
}
