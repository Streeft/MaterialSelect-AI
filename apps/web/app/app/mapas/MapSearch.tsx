"use client";

import { useMemo } from "react";
import type { MapPoint } from "@/lib/types";
import { ptBR } from "@/lib/i18n";
import { Combobox, type ComboboxOption } from "@/components/ui";

const t = ptBR.map;

/**
 * D-269: find a record of the map by its name. In the test of the TCC most
 * participants could not find a material among the points; this field lists the
 * points the map plots (nothing else — a record the filters left out is not
 * offered), and choosing one puts it in `?destaque=`, the highlight the server
 * already draws, the same one a study or the tray uses. The field only matches
 * names; it never reads or orders a value.
 */
export function MapSearch({
  points,
  recordLabel,
  onFind,
}: {
  points: MapPoint[];
  recordLabel?: string;
  onFind: (id: number, name: string) => void;
}) {
  const options = useMemo<ComboboxOption[]>(
    () =>
      points.map((point) => ({
        value: String(point.material_id),
        label: point.material_name,
        description: point.class_name,
        keywords: [point.class_name],
      })),
    [points],
  );
  if (points.length === 0) return null;
  return (
    <Combobox
      label={t.searchLabel(recordLabel ?? t.searchMaterial)}
      hint={t.searchHint}
      placeholder={t.searchPlaceholder}
      options={options}
      value=""
      clearOnSelect
      noMatchText={t.searchNoMatch}
      onChange={(value) => {
        const point = points.find((p) => String(p.material_id) === value);
        if (point) onFind(point.material_id, point.material_name);
      }}
      className="max-w-md"
    />
  );
}
