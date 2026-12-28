"use client";

import { useQuery } from "@tanstack/react-query";
import { listProcessAttributes, listProcessClasses } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { processoText as t } from "@/lib/i18n-processo";
import { ProcessForm } from "@/components/process/ProcessForm";
import { Breadcrumb, ErrorState, LoadingState, PageDoc } from "@/components/ui";
import { IconPlus } from "@/components/ui/icons";

/** A process of the reader's own, from scratch (D-320). */
export default function NewProcessPage() {
  const classes = useQuery({ queryKey: ["process-classes"], queryFn: listProcessClasses });
  const attributes = useQuery({
    queryKey: ["process-attributes"],
    queryFn: listProcessAttributes,
  });

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: ptBR.processes.backToProcesses, href: "/app/processos" },
          { label: t.createTitle },
        ]}
      />
      <PageDoc icon={<IconPlus className="h-5 w-5" />} title={t.createTitle} />
      {(classes.isLoading || attributes.isLoading) && (
        <LoadingState label={ptBR.processes.loading} />
      )}
      {(classes.isError || attributes.isError) && (
        <ErrorState
          title={t.loadError}
          onRetry={() => {
            void classes.refetch();
            void attributes.refetch();
          }}
        />
      )}
      {classes.data && attributes.data && (
        <ProcessForm classes={classes.data} attributes={attributes.data} />
      )}
    </div>
  );
}
