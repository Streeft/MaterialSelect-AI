"use client";

import { useParams } from "next/navigation";
import { ProjectLaudoScreen } from "@/components/laudo/LaudoScreen";
import { ErrorState } from "@/components/ui";
import { ptBR } from "@/lib/i18n";

/** `/app/projetos/ID/laudo` — the issued laudo of one project with parts (D-304). */
export default function ProjectLaudoPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return <ErrorState title={ptBR.projects.notFound} description={ptBR.projects.notFoundHint} />;
  }
  return (
    <div className="flex flex-col gap-4">
      <ProjectLaudoScreen projectId={id} />
    </div>
  );
}
