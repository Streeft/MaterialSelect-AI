"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getProcess, listProcessAttributes, listProcessClasses } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { processoText as t } from "@/lib/i18n-processo";
import { ProcessForm } from "@/components/process/ProcessForm";
import {
  Alert,
  Breadcrumb,
  ButtonLink,
  ErrorState,
  LoadingState,
  PageDoc,
} from "@/components/ui";
import { IconPencil } from "@/components/ui/icons";

/** An own process open for writing (D-320). A catalogue one says why it is not. */
export default function EditProcessPage() {
  const { slug } = useParams<{ slug: string }>();
  const process = useQuery({ queryKey: ["process", slug], queryFn: () => getProcess(slug) });
  const classes = useQuery({ queryKey: ["process-classes"], queryFn: listProcessClasses });
  const attributes = useQuery({
    queryKey: ["process-attributes"],
    queryFn: listProcessAttributes,
  });
  const loading = process.isLoading || classes.isLoading || attributes.isLoading;
  const failed = process.isError || classes.isError || attributes.isError;
  const sheet = `/app/processos/${slug}`;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: ptBR.processes.backToProcesses, href: "/app/processos" },
          ...(process.data ? [{ label: process.data.name, href: sheet }] : []),
          { label: t.editTitle },
        ]}
      />
      <PageDoc
        icon={<IconPencil className="h-5 w-5" />}
        title={process.data?.name ?? t.editTitle}
        properties={
          process.data ? <p className="text-body text-ink-muted">{t.editTitle}</p> : undefined
        }
      />
      {loading && <LoadingState label={ptBR.processes.loading} />}
      {failed && (
        <ErrorState
          title={t.loadError}
          onRetry={() => {
            void process.refetch();
            void classes.refetch();
            void attributes.refetch();
          }}
        />
      )}
      {process.data && !process.data.is_own_record && (
        <div className="flex flex-col items-start gap-3">
          <Alert tone="info">{t.readOnly}</Alert>
          <ButtonLink href={sheet}>{process.data.name}</ButtonLink>
        </div>
      )}
      {process.data?.is_own_record && classes.data && attributes.data && (
        <ProcessForm
          classes={classes.data}
          attributes={attributes.data}
          initial={process.data}
        />
      )}
    </div>
  );
}
