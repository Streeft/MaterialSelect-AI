"use client";

import { MenuButton, MenuItem } from "@/components/ui/Menu";
import { ptBR } from "@/lib/i18n";

/**
 * "Ordenar por" for a list that has no header to click (D-299): cards and
 * rows. The current order is in the trigger's own text, so it is read without
 * opening the menu, and the menu marks it (M3 selected item).
 */
export function SortMenu<K extends string>({
  value,
  options,
  onChange,
}: {
  value: K;
  options: readonly { value: K; label: string }[];
  onChange: (value: K) => void;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <MenuButton label={ptBR.ui.sortedBy(current?.label ?? "")}>
      {options.map((option) => (
        <MenuItem
          key={option.value}
          selected={option.value === value}
          onSelect={() => onChange(option.value)}
        >
          {option.label}
        </MenuItem>
      ))}
    </MenuButton>
  );
}
