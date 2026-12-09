import { ptBR } from "@/lib/i18n";
import { Badge } from "./Badge";

/**
 * "Dado de demonstração" (D-265, reverte o item 4 da D-138).
 *
 * O teste do TCC mostrou que só 3 de 7 participantes perceberam que os valores
 * eram fictícios, então o selo volta à tela, e só à tela: os arquivos exportados
 * continuam sem aviso (`docs/CLAUDE.md` §1.8). A decisão vem pronta do servidor
 * (`includes_demo`, calculado por `app/domain/demo_flag.py`); este componente
 * não olha material nem fonte, só mostra ou não mostra. A dica do `title` só
 * repete por extenso o que o rótulo já diz.
 */
export function DemoDataBadge({
  includesDemo,
  className,
}: {
  includesDemo: boolean | undefined;
  className?: string;
}) {
  if (!includesDemo) return null;
  return (
    <Badge tone="warning" title={ptBR.demoData.hint} className={className}>
      {ptBR.demoData.badge}
    </Badge>
  );
}
