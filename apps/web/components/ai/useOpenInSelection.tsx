"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/lib/auth";
import { planText as p } from "@/lib/i18n-plan";
import { selectionHrefWithFunction } from "@/lib/selection/functionParam";
import { PLAN_DRAFT_HREF, hasSelectionDraft, writePlanDraft } from "@/lib/selection/planDraft";
import { Alert, ConfirmDialog } from "@/components/ui";
import type { PlanComponent } from "@/lib/types";

/**
 * "Abrir na Seleção" for one part of a proposal (D-225, D-251): the part's study
 * goes into the wizard's draft and the wizard opens. A draft already in this
 * browser is the reader's work, so replacing it is asked first; storage that
 * refuses (a private window) still opens the wizard, with the function only.
 * Shared by the Início's box and the conversation bubble (D-266).
 */
export function useOpenInSelection(onOpen?: () => void): {
  open: (component: PlanComponent) => void;
  ui: ReactNode;
} {
  const router = useRouter();
  const me = useCurrentUser();
  const [replacing, setReplacing] = useState<PlanComponent | null>(null);
  const [draftFailed, setDraftFailed] = useState(false);

  function writeAndOpen(userId: number | string, component: PlanComponent) {
    onOpen?.();
    if (writePlanDraft(userId, component)) {
      router.push(PLAN_DRAFT_HREF);
      return;
    }
    setDraftFailed(true);
    router.push(selectionHrefWithFunction(component.function_text));
  }

  function open(component: PlanComponent) {
    const userId = me.data?.id;
    if (userId === undefined) {
      onOpen?.();
      router.push(selectionHrefWithFunction(component.function_text));
      return;
    }
    if (hasSelectionDraft(userId)) setReplacing(component);
    else writeAndOpen(userId, component);
  }

  const ui = (
    <>
      {draftFailed && <Alert tone="warning">{p.draftFailed}</Alert>}
      <ConfirmDialog
        open={replacing !== null}
        title={p.replaceDraftTitle}
        message={p.replaceDraftMessage}
        confirmLabel={p.replaceDraftConfirm}
        onCancel={() => setReplacing(null)}
        onConfirm={() => {
          const component = replacing;
          setReplacing(null);
          if (component && me.data) writeAndOpen(me.data.id, component);
        }}
      />
    </>
  );
  return { open, ui };
}
