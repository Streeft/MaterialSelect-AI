"use client";

import { useQuery } from "@tanstack/react-query";
import { getLatestSelectionRun, getMyRecords } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { compareViewText } from "@/lib/i18n-compare-view";
import type { Bookmark } from "@/lib/types";
import { MY_RECORDS_KEY } from "@/components/my-records/FavoriteButton";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardBody,
  ErrorState,
  InfoTip,
  ListSkeleton,
} from "@/components/ui";
import { resolveClassicPairs } from "@/lib/compareClassics";

const t = compareViewText.empty;

/** Shortcuts per group: a shelf, not a history (the full list is "Meus registros"). */
const SHOWN = 8;

/** D-232: how many candidates of a study the shortcut carries — a shortlist, not the whole result. */
export const STUDY_TOP = 5;

interface Suggestion {
  id: number;
  name: string;
}

/** The materials of a bookmark list, once each, without those already on the table. */
function materialsOf(
  bookmarks: Bookmark[],
  skip: ReadonlySet<number>,
  seen: Set<number>,
): Suggestion[] {
  const out: Suggestion[] = [];
  for (const bookmark of bookmarks) {
    const material = bookmark.material;
    if (bookmark.universe !== "material" || !material || !material.name) continue;
    if (skip.has(material.id) || seen.has(material.id)) continue;
    seen.add(material.id);
    out.push({ id: material.id, name: material.name });
  }
  return out;
}

/**
 * D-250: "último estudo executado". The last run the reader kept in a study's
 * history (D-245), read from `GET /api/selection/runs/latest`: its first
 * candidates in the run's own rank order (the server orders them and drops
 * those no longer in the catalogue), handed to the comparator. Nothing is run
 * again — the shortlist is what that run answered. Without a kept run the
 * shelf explains how to keep one, with a way to the Seleção.
 */
function LastRunShelf({ onAdd }: { onAdd: (ids: number[]) => void }) {
  const latest = useQuery({
    queryKey: ["selection-latest-run", STUDY_TOP],
    queryFn: () => getLatestSelectionRun(STUDY_TOP),
  });

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-body font-semibold text-ink">{t.lastStudy}</h3>
        {latest.data ? (
          <p className="text-caption text-ink-muted">
            {t.lastStudyHint(latest.data.top.length, formatDateTime(latest.data.run.created_at) ?? "—")}
          </p>
        ) : null}
      </div>
      {latest.isPending ? <ListSkeleton label={t.lastStudyLoading} count={1} /> : null}
      {latest.isError ? <ErrorState error={latest.error} onRetry={() => void latest.refetch()} /> : null}
      {latest.data === null ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-support font-medium text-ink">{t.noRunTitle}</p>
          <p className="max-w-prose text-caption text-ink-muted">{t.noRunBody}</p>
          <ButtonLink href="/app/selecao" size="sm" variant="secondary">
            {t.openSelection}
          </ButtonLink>
        </div>
      ) : null}
      {latest.data ? (
        latest.data.top.length >= 2 ? (
          <div>
            <Button
              size="sm"
              variant="tonal"
              onClick={() => onAdd(latest.data!.top.map((entry) => entry.record_id))}
            >
              {t.compareStudyTop(latest.data.study_name)}
            </Button>
          </div>
        ) : (
          <Alert tone="warning" role="status">
            {t.studyTooFew(latest.data.study_name)}
          </Alert>
        )
      ) : null}
      {latest.data && latest.data.gone > 0 ? (
        <p className="text-caption text-ink-muted">{t.lastStudyGone(latest.data.gone)}</p>
      ) : null}
    </div>
  );
}

function Shelf({
  title,
  what,
  items,
  onAdd,
}: {
  title: string;
  what: string;
  items: Suggestion[];
  onAdd: (ids: number[]) => void;
}) {
  if (items.length === 0) return null;
  const shown = items.slice(0, SHOWN);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-body font-semibold text-ink">{title}</h3>
        {shown.length >= 2 ? (
          <Button size="sm" variant="tonal" onClick={() => onAdd(shown.map((item) => item.id))}>
            {t.compareAll(shown.length, what)}
          </Button>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-2">
        {shown.map((item) => (
          <li key={item.id} className="min-w-0 max-w-full">
            <Button
              size="sm"
              variant="secondary"
              className="max-w-full break-words"
              aria-label={t.addOne(item.name)}
              onClick={() => onAdd([item.id])}
            >
              {item.name}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * What the comparator says before anything is chosen (D-214): why it needs two
 * or more materials and where to get them from. The shortcuts are what the app
 * already keeps for the reader — the materials they starred and the ones they
 * opened last, from the same `/my-records` payload (and query key) the sheet's
 * star and the home page read — so no new endpoint and no new state (the
 * last-run shelf reads the run history's own endpoint, D-250). A
 * suggestion is only a way to fill step 1: the comparison itself is the same
 * request as one built by hand.
 */
export function CompareSuggestions({
  chosen,
  onAdd,
  catalogue = [],
}: {
  chosen: readonly number[];
  onAdd: (ids: number[]) => void;
  /** D-221/D-230: the catalogue the classic pairs are looked up in, by name and class. */
  catalogue?: readonly { id: number; name: string; class_slug: string }[];
}) {
  const classics = resolveClassicPairs(catalogue);
  const records = useQuery({ queryKey: MY_RECORDS_KEY, queryFn: getMyRecords });
  const skip = new Set(chosen);
  const seen = new Set<number>();
  const favorites = materialsOf(records.data?.favorites ?? [], skip, seen);
  const recents = materialsOf(records.data?.recents ?? [], skip, seen);
  const nothing = records.data !== undefined && favorites.length === 0 && recents.length === 0;

  return (
    <Card>
      <CardBody className="flex flex-col gap-4">
        {/* D-272: this card is the comparator's empty state, and its line says what to do next: it stays written. */}
        <div className="flex flex-col gap-1">
          <h2 className="text-heading text-ink">{t.title}</h2>
          <p className="max-w-prose text-body text-ink-muted">{t.body}</p>
        </div>

        {records.isPending && <ListSkeleton label={t.loading} count={2} />}
        {records.isError && <ErrorState error={records.error} onRetry={() => void records.refetch()} />}

        {records.data && (
          <>
            <Shelf title={t.favorites} what={t.whatFavorites} items={favorites} onAdd={onAdd} />
            <Shelf title={t.recents} what={t.whatRecents} items={recents} onAdd={onAdd} />
          </>
        )}

        <LastRunShelf onAdd={onAdd} />

        {/* D-221: the third way in — pairs every course compares first, each
            found in this catalogue by name; a pair it lacks is not offered. */}
        {classics.length > 0 && (
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center gap-1">
              <h3 className="text-body font-semibold text-ink">{t.classics}</h3>
              <InfoTip label={t.classics}>{t.classicsHint}</InfoTip>
            </div>
            <ul className="flex flex-wrap gap-2">
              {classics.map((pair) => (
                <li key={pair.ids.join("-")} className="min-w-0 max-w-full">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="max-w-full break-words"
                    aria-label={t.comparePair(`${pair.labels[0]} × ${pair.labels[1]}`, pair.names[0], pair.names[1])}
                    title={`${pair.names[0]} × ${pair.names[1]}`}
                    onClick={() => onAdd([...pair.ids])}
                  >
                    {pair.labels[0]} × {pair.labels[1]}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {nothing && (
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-prose text-body text-ink-muted">{t.nothingYet}</p>
            <ButtonLink href="/app/catalogo" size="sm" variant="secondary">
              {t.browse}
            </ButtonLink>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
