"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProcess, duplicateProcess } from "@/lib/api";
import { describeApiError } from "@/lib/errors";
import { forgetNavEntry } from "@/lib/navMemory";
import { processoText as t } from "@/lib/i18n-processo";
import type { ProcessDetail } from "@/lib/types";
import { Alert, Button, ButtonLink, ConfirmDialog } from "@/components/ui";
import { refreshProcesses } from "./refreshProcesses";

/** What the reader can do with this process (D-320): copy any, edit and withdraw their own. */
export function ProcessActions({ process }: { process: ProcessDetail }) {
  const router = useRouter();
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const duplicate = useMutation({
    mutationFn: () => duplicateProcess(process.slug),
    onSuccess: (copy) => {
      refreshProcesses(client);
      client.setQueryData(["process", copy.slug], copy);
      router.push(`/app/processos/${copy.slug}`);
    },
    onError: (err) => setError(describeApiError(err, t.duplicateError)),
  });
  const remove = useMutation({
    mutationFn: () => deleteProcess(process.slug),
    onSuccess: () => {
      // Off the sheet first: refreshing it here would ask for a record that is gone.
      router.push("/app/processos");
      forgetNavEntry(`/app/processos/${process.slug}`);
      client.removeQueries({ queryKey: ["process", process.slug], type: "inactive" });
      refreshProcesses(client);
    },
    onError: (err) => setError(describeApiError(err, t.removeError)),
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {process.is_own_record && (
          <ButtonLink
            size="sm"
            variant="secondary"
            href={`/app/processos/${process.slug}/editar`}
          >
            {t.edit}
          </ButtonLink>
        )}
        <Button
          size="sm"
          variant="secondary"
          loading={duplicate.isPending}
          onClick={() => {
            setError(null);
            duplicate.mutate();
          }}
        >
          {duplicate.isPending ? t.duplicating : t.duplicate}
        </Button>
        {process.is_own_record && (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            {t.remove}
          </Button>
        )}
      </div>
      <p className="text-support text-ink-muted">
        {process.is_own_record ? t.ownNotice : t.duplicateHint}
      </p>
      {error && (
        <Alert tone="danger" role="alert">
          {error}
        </Alert>
      )}
      <ConfirmDialog
        open={confirming}
        title={t.removeTitle(process.name)}
        message={t.removeBody}
        confirmLabel={t.remove}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setError(null);
          remove.mutate();
        }}
      />
    </div>
  );
}
