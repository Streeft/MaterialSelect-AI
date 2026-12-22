import { ptBR } from "@/lib/i18n";
import type { AssemblyPart, PartRole } from "@/lib/types";

const t = ptBR.projects;
const ORDER: readonly PartRole[] = ["estrutural", "fixacao", "acabamento", "outro"];

/**
 * The object as blocks (D-298): one block per part, in the project's order, under the role it
 * plays. Every block has the same size on purpose — a size drawn from the mass would be a figure
 * computed here (ADR 0004), and one drawn from nothing would be read as a measure. Each block is a
 * link to the part's card, so the diagram is also the index of a long project.
 */
export function ProjectDiagram({ parts }: { parts: AssemblyPart[] }) {
  const roles = ORDER.filter((role) => parts.some((part) => part.role === role));
  return (
    <figure aria-label={t.diagram.title} className="well m-0 flex flex-col gap-3">
      <figcaption className="text-support text-ink-muted">{t.diagram.caption}</figcaption>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {roles.map((role) => (
          <div key={role} role="group" aria-label={t.roles[role]} className="flex min-w-0 flex-col gap-2">
            <p className="text-caption font-semibold text-ink-muted">{t.roles[role]}</p>
            <ul className="flex flex-wrap gap-2">
              {parts
                .filter((part) => part.role === role)
                .map((part) => (
                  <li key={part.id} className="flex">
                    <a
                      href={`#peca-${part.id}`}
                      className="ds-part-block"
                      data-empty={part.material === null || undefined}
                    >
                      <span className="break-words font-semibold text-ink">
                        {t.diagram.block(part.name, part.quantity)}
                      </span>
                      <span className="break-words text-caption text-ink-muted">
                        {part.material?.name ?? t.materialNone}
                      </span>
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </figure>
  );
}
