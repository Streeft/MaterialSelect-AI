"use client";

import { useQuery } from "@tanstack/react-query";
import { getMaterial } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { PropertyGroupCard } from "@/components/PropertyGroup";
import { Button, DemoDataBadge, ErrorState, LoadingIndicator, SidePeek } from "@/components/ui";

const t = ptBR.selection.peek;

/**
 * D-269: the sheet of a candidate, opened beside the result. In the test of the
 * TCC the reader who went to a sheet could not find the way back to the study,
 * and the run lives in the page — leaving it lost the result. The peek keeps
 * the reader on the result: closing it ("Voltar ao estudo", Esc, the scrim) is
 * the way back, and the whole page is one link away. The values are the sheet's
 * own (`PropertyGroupCard`), with the same query key as the full sheet.
 */
export function CandidatePeek({
  candidate,
  onClose,
}: {
  candidate: { id: number; name: string } | null;
  onClose: () => void;
}) {
  const id = candidate?.id ?? 0;
  const material = useQuery({
    queryKey: ["material", id, null],
    queryFn: () => getMaterial(id),
    enabled: candidate !== null,
  });
  return (
    <SidePeek
      open={candidate !== null}
      title={candidate?.name ?? ""}
      onClose={onClose}
      openHref={candidate ? `/app/materiais/${candidate.id}` : undefined}
    >
      <div className="flex flex-col gap-4">
        <div>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t.back}
          </Button>
        </div>
        {material.isLoading ? (
          <div className="flex justify-center py-8">
            <LoadingIndicator label={t.loading} />
          </div>
        ) : material.isError ? (
          <ErrorState title={t.error} error={material.error} onRetry={() => void material.refetch()} />
        ) : material.data ? (
          <>
            <DemoDataBadge includesDemo={material.data.includes_demo} className="self-start" />
            {material.data.description ? (
              <p className="max-w-prose text-support text-ink-muted">{material.data.description}</p>
            ) : null}
            {material.data.property_groups.length === 0 ? (
              <p className="text-support text-ink-muted">{t.noProperties}</p>
            ) : (
              material.data.property_groups.map((group) => (
                <PropertyGroupCard key={group.category} group={group} />
              ))
            )}
          </>
        ) : null}
      </div>
    </SidePeek>
  );
}
