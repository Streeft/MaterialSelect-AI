"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getMyRecords, listCatalogReleases, listNotebooks, listStudies } from "@/lib/api";
import { useCurrentUser } from "@/lib/auth";
import { groupForPath } from "@/lib/design/sections";
import { countLabel, formatDate } from "@/lib/format";
import { ptBR } from "@/lib/i18n";
import { useMapUrl, useRecents } from "@/lib/navMemory";
import { usePinnedMaps } from "@/lib/pinnedMaps";
import { draftKey, parseDraft } from "@/lib/selectionDraft";
import type { Bookmark, StudySummary } from "@/lib/types";
import { MY_RECORDS_KEY } from "@/components/my-records/FavoriteButton";
import { bookmarkClass, bookmarkHref, bookmarkName } from "@/components/my-records/bookmark";
import { GROUPS } from "@/components/layout/AppSidebar";
import { EmptyState, ErrorState, ListSkeleton, Tabs } from "@/components/ui";
import {
  IconBook,
  IconFilter,
  IconGear,
  IconLayers,
  IconNotebook,
  IconScatter,
} from "@/components/ui/icons";
import { FeedList, type FeedItem } from "./FeedRow";

const t = ptBR.home;
const f = t.feed;

type FeedTab = "sugeridos" | "recentes" | "favoritos" | "estudos" | "novidades";
const TABS = (["sugeridos", "recentes", "favoritos", "estudos", "novidades"] as const).map((id) => ({
  id,
  label: f.tabs[id],
}));

/** A list on the Início is a way back in, not a history; the full lists are one link away. */
const SHOWN = 10;
/** How many of the last records opened "Sugeridos" repeats. */
const SUGGESTED_RECENTS = 2;

function subscribeStorage(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A record that no longer resolves has no link and no name, and is skipped (D-132). */
function bookmarkItem(bookmark: Bookmark, reason: (when: string) => string): FeedItem | null {
  const href = bookmarkHref(bookmark);
  const name = bookmarkName(bookmark);
  if (!href || !name) return null;
  const material = bookmark.universe === "material";
  const when = formatDate(bookmark.at);
  const parts = [material ? ptBR.nav.catalog : ptBR.nav.processes, bookmarkClass(bookmark)?.name];
  return {
    id: href,
    href,
    name,
    icon: material ? IconBook : IconGear,
    path: parts.filter(Boolean).join(" / "),
    reason: when ? reason(when) : undefined,
    kind: material ? ptBR.myRecords.universeMaterial : ptBR.myRecords.universeProcess,
  };
}

function bookmarkItems(list: readonly Bookmark[], reason: (when: string) => string): FeedItem[] {
  return list.map((b) => bookmarkItem(b, reason)).filter((item): item is FeedItem => item !== null);
}

function studyItem(study: StudySummary, reason: string): FeedItem {
  return {
    id: `estudo-${study.id}`,
    href: `/app/selecao?estudo=${study.id}`,
    name: study.name,
    icon: IconFilter,
    path: ptBR.nav.selection,
    reason,
    kind: f.kinds.study,
  };
}

const ICON_OF = new Map(GROUPS.flatMap((g) => g.items.map((i) => [i.href, i.icon] as const)));

/** What someone comes to do (D-222), after what they were already doing. */
const TASKS: FeedItem[] = t.tasks.map((task) => ({
  id: `tarefa-${task.href}`,
  href: task.href,
  name: task.label,
  icon: ICON_OF.get(task.href) ?? IconBook,
  path: groupForPath(task.href) ?? "",
  reason: task.hint,
  kind: f.kinds.tool,
}));

/**
 * What the reader left open: the Selection's local draft (D-139), the map at
 * the address it was left at (D-232), the latest notebook and study, the maps
 * pinned to the Início (D-221) and the last records opened. Nothing here has an
 * endpoint of its own, and what does not load is left out: a suggestion is not
 * worth an error.
 */
function useSuggested(): FeedItem[] {
  const me = useCurrentUser();
  const visited = useRecents();
  const mapUrl = useMapUrl();
  const pinned = usePinnedMaps();
  const notebooks = useQuery({ queryKey: ["notebooks", false], queryFn: () => listNotebooks(false) });
  const studies = useQuery({ queryKey: ["studies"], queryFn: listStudies });
  const records = useQuery({ queryKey: MY_RECORDS_KEY, queryFn: getMyRecords });

  // The draft lives in this browser's storage, which the server render cannot see.
  const userId = me.data?.id;
  const rawDraft = useSyncExternalStore(
    subscribeStorage,
    () => (userId === undefined ? null : readStored(draftKey(userId))),
    () => null,
  );
  const draft = useMemo(() => parseDraft(rawDraft), [rawDraft]);

  const items: FeedItem[] = [];
  if (draft) {
    const when = formatDate(draft.savedAt);
    items.push({
      id: "rascunho",
      href: "/app/selecao",
      name: draft.data.name.trim() || draft.data.functionText.trim() || t.resumeDraftFallback,
      icon: IconFilter,
      path: ptBR.nav.selection,
      reason: when ? t.resumeDraftSaved(when) : undefined,
      kind: f.kinds.draft,
    });
  }
  const map = visited.find((e) => e.href === "/app/mapas" || e.href.startsWith("/app/mapas/"));
  if (map) {
    items.push({
      id: "ultimo-mapa",
      href: mapUrl ?? map.href,
      name: map.label,
      icon: IconScatter,
      path: ptBR.nav.maps,
      reason: f.lastMap,
      kind: f.kinds.map,
    });
  }
  const notebook = [...(notebooks.data ?? [])].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
  if (notebook) {
    items.push({
      id: `caderno-${notebook.id}`,
      href: `/app/cadernos/${notebook.id}`,
      name: `${notebook.emoji} ${notebook.title}`,
      icon: IconNotebook,
      path: ptBR.nav.notebooks,
      reason: f.lastNotebook(notebook.source_count),
      kind: f.kinds.notebook,
    });
  }
  const study = [...(studies.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (study) items.push(studyItem(study, f.lastStudy));
  for (const pin of pinned) {
    items.push({
      id: `mapa-fixado-${pin.id}`,
      href: `/app/mapas?grafico=${pin.id}`,
      name: pin.name,
      icon: IconScatter,
      path: ptBR.nav.maps,
      reason: f.pinnedMap,
      kind: f.kinds.map,
    });
  }
  items.push(...bookmarkItems(records.data?.recents ?? [], f.openedOn).slice(0, SUGGESTED_RECENTS));
  return items;
}

function Suggested() {
  return <FeedList items={[...useSuggested(), ...TASKS]} label={f.tabs.sugeridos} />;
}

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <p className="mt-2">
      <Link href={href} className="touch-target text-support text-accent underline">
        {children}
      </Link>
    </p>
  );
}

function Records({ which }: { which: "recents" | "favorites" }) {
  const records = useQuery({ queryKey: MY_RECORDS_KEY, queryFn: getMyRecords });
  if (records.isPending) return <ListSkeleton />;
  const recent = which === "recents";
  if (records.isError) {
    return (
      <ErrorState
        description={recent ? t.recentError : f.favoritesError}
        onRetry={() => records.refetch()}
      />
    );
  }
  const items = bookmarkItems(records.data[which], recent ? f.openedOn : f.starredOn);
  if (items.length === 0) {
    return recent ? (
      <EmptyState title={t.recentEmpty} description={t.recentEmptyHint} />
    ) : (
      <EmptyState title={f.favoritesEmpty} description={f.favoritesEmptyHint} />
    );
  }
  return (
    <>
      <FeedList items={items.slice(0, SHOWN)} label={recent ? f.tabs.recentes : f.tabs.favoritos} />
      <More href={recent ? "/app/meus-registros" : "/app/meus-registros?visao=favoritos"}>
        {f.allRecords}
      </More>
    </>
  );
}

function Studies() {
  const studies = useQuery({ queryKey: ["studies"], queryFn: listStudies });
  if (studies.isPending) return <ListSkeleton />;
  if (studies.isError) return <ErrorState description={t.savedError} onRetry={() => studies.refetch()} />;
  if (studies.data.length === 0) {
    return <EmptyState title={t.savedEmpty} description={t.savedEmptyHint} />;
  }
  return (
    <FeedList
      label={f.tabs.estudos}
      items={studies.data.map((study) =>
        studyItem(
          study,
          [
            countLabel(study.constraint_count, t.constraintOne, t.constraintMany),
            countLabel(study.criterion_count, t.criterionOne, t.criterionMany),
            formatDate(study.created_at),
          ]
            .filter(Boolean)
            .join(", "),
        ),
      )}
    />
  );
}

/** The imported releases of the catalogue (D-108, D-222). The demo seed never counts as news. */
function News() {
  const releases = useQuery({ queryKey: ["catalog-releases"], queryFn: listCatalogReleases });
  if (releases.isPending) return <ListSkeleton />;
  if (releases.isError) return <ErrorState description={f.newsError} onRetry={() => releases.refetch()} />;
  const items = releases.data
    .filter((r) => !r.is_demo && r.imported_at)
    .sort((a, b) => (b.imported_at ?? "").localeCompare(a.imported_at ?? ""))
    .slice(0, SHOWN)
    .map<FeedItem>((r) => {
      const when = formatDate(r.imported_at!);
      return {
        id: r.slug,
        href: "/app/catalogo/releases",
        name: t.newsRelease(r.name, r.release),
        icon: IconLayers,
        path: ptBR.nav.catalog,
        reason: [t.newsCount(r.material_count), when ? t.newsWhen(when) : null].filter(Boolean).join(". "),
        kind: f.kinds.release,
      };
    });
  if (items.length === 0) return <EmptyState title={f.newsEmpty} description={f.newsEmptyHint} />;
  return <FeedList items={items} label={f.tabs.novidades} />;
}

const PANELS: Record<FeedTab, () => ReactNode> = {
  sugeridos: () => <Suggested />,
  recentes: () => <Records which="recents" />,
  favoritos: () => <Records which="favorites" />,
  estudos: () => <Studies />,
  novidades: () => <News />,
};

/**
 * D-310: one list with tabs in place of the seven stacked shelves of the
 * Início. Every shelf is still here, as a tab or as rows of "Sugeridos", and
 * an empty one no longer takes a third of the screen.
 */
export function HomeFeed() {
  const [tab, setTab] = useState<FeedTab>("sugeridos");
  return (
    <section aria-label={f.label}>
      <Tabs label={f.label} items={TABS} value={tab} onChange={setTab} className="ds-pill-tabs">
        {PANELS[tab]()}
      </Tabs>
    </section>
  );
}
