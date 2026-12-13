"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createNotebook } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { MenuButton, MenuItem } from "@/components/ui";
import { useSnackbar } from "@/components/ui/Snackbar";
import { NOTEBOOKS_KEY, notebookKey } from "@/components/notebooks/keys";

const t = ptBR.home.newMenu;

/**
 * "Novo" (D-195): the things a reader creates, one gesture away. Since D-275
 * it is a menu button in the page's header and no longer a floating one: the
 * corner belongs to the assistant's bubble alone, and on a phone the two used
 * to cover the guide's last row. A notebook is created here and opened, as the
 * button on Cadernos does; the other two open the screen where they are made.
 */
export function NewMenu() {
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
    <MenuButton label={t.label} size="sm">
      <MenuItem onSelect={() => router.push("/app/selecao")}>{t.study}</MenuItem>
      <MenuItem onSelect={() => router.push("/app/materiais/novo")}>{t.material}</MenuItem>
      <MenuItem onSelect={() => notebook.mutate()}>{t.notebook}</MenuItem>
    </MenuButton>
  );
}
