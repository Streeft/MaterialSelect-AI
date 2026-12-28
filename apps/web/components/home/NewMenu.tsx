"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createNotebook } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { processoText } from "@/lib/i18n-processo";
import { MenuButton, MenuItem } from "@/components/ui";
import { IconPlus } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useSnackbar } from "@/components/ui/Snackbar";
import { NOTEBOOKS_KEY, notebookKey } from "@/components/notebooks/keys";

const t = ptBR.home.newMenu;

/**
 * "Novo" (D-195): the things a reader creates, one gesture away. Since D-275
 * it is a menu button in the page's header and no longer a floating one: the
 * corner belongs to the assistant's bubble alone, and on a phone the two used
 * to cover the guide's last row. Since D-310 it opens the menu too, above every
 * destination: creating is one click away from any screen. A notebook is created here and opened, as the
 * button on Cadernos does; the other two open the screen where they are made.
 */
export function NewMenu({ rail = false, collapsed = false }: { rail?: boolean; collapsed?: boolean }) {
  const router = useRouter();
  const client = useQueryClient();
  const { notify } = useSnackbar();
  const notebook = useMutation({
    mutationFn: () => createNotebook(),
    onSuccess: async (created) => {
      client.setQueryData(notebookKey(created.id), created);
      await client.invalidateQueries({ queryKey: NOTEBOOKS_KEY });
      router.push(`/app/cadernos/${created.id}`);
    },
    // The snackbar is a polite live region already: no second announcement.
    onError: () => notify({ message: t.notebookError }),
  });

  return (
    <MenuButton
      label={t.label}
      size="sm"
      align={rail ? "start" : "end"}
      icon={<IconPlus className="h-4 w-4" />}
      iconOnly={collapsed}
      className={cn("ds-new-btn", rail && !collapsed && "w-full")}
    >
      <MenuItem onSelect={() => router.push("/app/selecao")}>{t.study}</MenuItem>
      <MenuItem onSelect={() => router.push("/app/materiais/novo")}>{t.material}</MenuItem>
      <MenuItem onSelect={() => router.push("/app/processos/novo")}>{processoText.create}</MenuItem>
      <MenuItem onSelect={() => notebook.mutate()}>{t.notebook}</MenuItem>
    </MenuButton>
  );
}
