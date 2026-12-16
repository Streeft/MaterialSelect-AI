"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MyRecords, Universe } from "@/lib/types";
import { addFavorite, getMyRecords, removeFavorite } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { IconButton } from "@/components/ui";
import { IconStar } from "@/components/ui/icons";
import { useAnnounce } from "@/components/ui/Announcer";
import { useOptionalSnackbar } from "@/components/ui/Snackbar";

const t = ptBR.myRecords;

/** The query key the user's own space is cached under, shared with its page. */
export const MY_RECORDS_KEY = ["my-records"] as const;

function isFavorited(data: MyRecords | undefined, universe: Universe, recordId: number): boolean {
  if (!data) return false;
  return data.favorites.some((bookmark) => {
    if (bookmark.universe !== universe) return false;
    const record = universe === "material" ? bookmark.material : bookmark.process;
    return record?.id === recordId;
  });
}

/**
 * The star on a datasheet (P1-4).
 *
 * It reads its state from the same `my-records` query the user's own space
 * renders, rather than from a prop the datasheet would have to fetch and keep
 * fresh. That is what makes the star and the page incapable of disagreeing:
 * both mutations write the server's whole answer back into this one cache
 * entry, so un-starring from the page updates the star on the sheet behind it.
 *
 * Optimistic (D-280, C4): the star shows the state the click asked for at once, from the
 * mutation's own variables, and the cache is untouched until the server answers. A refusal drops
 * the variables, so the star goes back by itself, and the screen says so: a star that silently
 * flipped back would be the misleading one. A second click while the first is in flight is ignored.
 */
export function FavoriteButton({
  universe,
  recordId,
}: {
  universe: Universe;
  recordId: number;
}) {
  const client = useQueryClient();
  const { data } = useQuery({ queryKey: MY_RECORDS_KEY, queryFn: getMyRecords });
  const favorited = isFavorited(data, universe, recordId);

  const snackbar = useOptionalSnackbar();
  const announce = useAnnounce();
  const mutation = useMutation({
    mutationFn: (next: boolean) =>
      next ? addFavorite(universe, recordId) : removeFavorite(universe, recordId),
    onSuccess: (fresh) => client.setQueryData(MY_RECORDS_KEY, fresh),
    onError: () => {
      if (snackbar) snackbar.notify({ message: t.favoriteError });
      else announce(t.favoriteError);
    },
  });
  const shown = mutation.isPending ? mutation.variables : favorited;

  return (
    <IconButton
      // A real toggle, not a button whose label happens to change: the state
      // has to be announced, and `toggle`/`selected` is what puts
      // `aria-pressed` on the button.
      toggle
      selected={shown}
      // The name says what the click will do, and `aria-pressed` says what
      // the state is. Both, because a name alone
      // makes a listener infer the state from a verb.
      label={shown ? t.removeFavorite : t.addFavorite}
      onClick={() => {
        if (!mutation.isPending) mutation.mutate(!favorited);
      }}
      className={shown ? "text-accent" : undefined}
      icon={<IconStar filled={shown} />}
    />
  );
}
