"use client";

import { useState } from "react";
import { useSavedViews, useViewRemoval } from "@/lib/savedViews";
import { savedCompareText as t } from "@/lib/i18n-saved-compare";
import type { SavedView } from "@/lib/types";
import { Alert, Button, Dialog, Input } from "@/components/ui";
import { MenuButton, MenuItem } from "@/components/ui/Menu";
import { IconPlus } from "@/components/ui/icons";

/** The address a saved comparison holds, always starting with "?"; empty when it has none. */
export function savedSearch(view: SavedView): string {
  const address = view.config.address ?? "";
  return address ? `?${address}` : "";
}

/**
 * Comparisons kept by name in the reader's account (D-303).
 *
 * What is kept is the comparator's own link (D-163): the choices, never a
 * number. Opening one asks the server again, so the table shows the catalogue
 * as it is today. The strip stays on the page, with every name in sight.
 */
export function SavedComparisons({
  search,
  canSave,
  openedId,
  onOpenedChange,
  onOpen,
}: {
  /** The query string of the comparison on screen, as `compareSearch` writes it. */
  search: string;
  /** There is something to compare on screen. */
  canSave: boolean;
  /** The kept comparison last opened or saved here; the page holds it, since opening remounts this strip. */
  openedId: number | null;
  onOpenedChange: (id: number | null) => void;
  onOpen: (search: string) => void;
}) {
  const saved = useSavedViews("comparador");
  const remove = useViewRemoval(saved, t.what);
  const [dialog, setDialog] = useState<{ view: SavedView | null } | null>(null);
  const [name, setName] = useState("");

  const matching = saved.views.find((view) => savedSearch(view) === search) ?? null;
  const opened = saved.views.find((view) => view.id === openedId) ?? null;
  const active = matching ?? opened;
  const drifted = active !== null && matching === null && canSave;
  const failure = saved.create.error ?? saved.update.error;

  function submit() {
    const chosen = name.trim();
    if (!chosen || !dialog) return;
    if (dialog.view) saved.update.mutate({ id: dialog.view.id, patch: { name: chosen } });
    else
      saved.create.mutate(
        { name: chosen, kind: "table", config: { address: search.replace(/^\?/, "") } },
        { onSuccess: (view) => onOpenedChange(view.id) },
      );
    setDialog(null);
  }

  if (saved.views.length === 0 && !canSave) return null;

  return (
    <section aria-label={t.title} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-support font-semibold text-ink">{t.title}</h2>
        <div role="group" aria-label={t.list} className="ds-views">
          {saved.views.map((view) => (
            <span key={view.id} className="ds-view-item">
              <button
                type="button"
                aria-pressed={active?.id === view.id}
                className="ds-view-tab m3-state"
                onClick={() => {
                  onOpenedChange(view.id);
                  onOpen(savedSearch(view));
                }}
              >
                <span className="truncate">{view.name}</span>
              </button>
              {active?.id === view.id ? (
                <MenuButton label={t.actions(view.name)} iconOnly icon={<span aria-hidden>⋯</span>}>
                  <MenuItem
                    onSelect={() => {
                      setName(view.name);
                      setDialog({ view });
                    }}
                  >
                    {t.rename}
                  </MenuItem>
                  <MenuItem
                    onSelect={() => {
                      onOpenedChange(null);
                      remove(view);
                    }}
                  >
                    {t.remove}
                  </MenuItem>
                </MenuButton>
              ) : null}
            </span>
          ))}
        </div>
        {drifted ? (
          <Button
            size="sm"
            variant="tonal"
            onClick={() =>
              saved.update.mutate({
                id: active.id,
                patch: { config: { address: search.replace(/^\?/, "") } },
              })
            }
          >
            {t.update(active.name)}
          </Button>
        ) : null}
        {canSave && matching === null ? (
          <Button
            size="sm"
            variant="secondary"
            icon={<IconPlus className="h-4 w-4" aria-hidden />}
            loading={saved.create.isPending}
            onClick={() => {
              setName("");
              setDialog({ view: null });
            }}
          >
            {t.save}
          </Button>
        ) : null}
      </div>
      {failure ? <Alert tone="danger">{failure.message}</Alert> : null}

      <Dialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog?.view ? t.renameTitle : t.saveTitle}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDialog(null)}>
              {t.cancel}
            </Button>
            <Button size="sm" variant="tonal" disabled={!name.trim()} onClick={submit}>
              {t.confirm}
            </Button>
          </>
        }
      >
        <Input
          label={t.name}
          hint={dialog?.view ? undefined : t.nameHint}
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
        />
      </Dialog>
    </section>
  );
}
