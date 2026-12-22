"use client";

import { useQuery } from "@tanstack/react-query";
import { listSources } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { Input, Select, SelectOption } from "@/components/ui";

const t = ptBR.detail.edit;

/** A registered source's id, or "" with the label of a new one. */
export interface SourceChoice {
  sourceId: string;
  source: string;
}

/** What the API takes: one of the two, never both; `null` when neither was given. */
export function toCitedSource(
  choice: SourceChoice,
): { source_id: number } | { source_label: string } | null {
  if (choice.sourceId !== "") return { source_id: Number(choice.sourceId) };
  const label = choice.source.trim();
  return label === "" ? null : { source_label: label };
}

/**
 * Where a hand-written row says its source (TM2-f, D-299): one already
 * registered, or the name of a new one. Composition, designations and curves
 * ask it the same way. A real record is never offered a demonstration source —
 * the backend refuses it too.
 */
export function SourceField({
  value,
  materialIsDemo,
  onChange,
}: {
  value: SourceChoice;
  materialIsDemo: boolean;
  onChange: (next: SourceChoice) => void;
}) {
  const sources = useQuery({ queryKey: ["sources"], queryFn: listSources, staleTime: 60_000 });
  const options = (sources.data ?? []).filter((s) => materialIsDemo || !s.is_demo);
  return (
    <>
      <Select
        label={t.source}
        className="w-56"
        value={value.sourceId}
        onChange={(e) => {
          const id = e.target.value;
          const chosen = options.find((s) => String(s.id) === id);
          onChange({ sourceId: id, source: chosen ? chosen.label : id === "" ? "" : value.source });
        }}
      >
        <SelectOption value="">{t.newSource}</SelectOption>
        {/* The row's own source stays choosable while the list loads or when it
            is not in it. */}
        {value.sourceId !== "" && !options.some((s) => String(s.id) === value.sourceId) && (
          <SelectOption value={value.sourceId}>{value.source}</SelectOption>
        )}
        {options.map((s) => (
          <SelectOption key={s.id} value={String(s.id)}>
            {s.label}
          </SelectOption>
        ))}
      </Select>
      {value.sourceId === "" && (
        <Input
          label={t.newSourceLabel}
          className="w-56"
          value={value.source}
          onChange={(e) => onChange({ sourceId: "", source: e.target.value })}
        />
      )}
    </>
  );
}
