"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { quickSearch, type QuickSearchHit } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { SEARCH_DEBOUNCE_MS, searchHitHref } from "@/components/layout/GlobalSearch";
import { Button, ErrorState } from "@/components/ui";
import { IconBook, IconFilter, IconGear, IconNotebook, IconSearch } from "@/components/ui/icons";
import { FeedList, type FeedItem } from "./FeedRow";

const t = ptBR.home.search;
const kinds = ptBR.home.feed.kinds;

const KIND: Record<QuickSearchHit["kind"], Pick<FeedItem, "icon" | "kind" | "path">> = {
  material: { icon: IconBook, kind: ptBR.myRecords.universeMaterial, path: ptBR.nav.catalog },
  process: { icon: IconGear, kind: ptBR.myRecords.universeProcess, path: ptBR.nav.processes },
  notebook: { icon: IconNotebook, kind: kinds.notebook, path: ptBR.nav.notebooks },
  study: { icon: IconFilter, kind: kinds.study, path: ptBR.nav.selection },
};

/**
 * "Buscar" on the Início's box (D-310): the same ranked search as Ctrl+K
 * (D-207), with its results in rows under the field. Enter goes on to the
 * Catálogo with the text, where the filters are.
 */
export function HomeSearch() {
  const router = useRouter();
  const inputId = useId();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const typed = text.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => setAsked(typed), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [typed]);

  const search = useQuery({
    queryKey: ["quick-search", asked],
    queryFn: ({ signal }) => quickSearch(asked, 6, signal),
    enabled: asked.length > 0,
    staleTime: 30_000,
  });
  const current = typed.length > 0 && asked === typed;
  const hits = current ? search.data?.items : undefined;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (typed) router.push(`/app/catalogo?busca=${encodeURIComponent(typed)}`);
  }

  return (
    <div className="space-y-3">
      <form role="search" onSubmit={submit} className="ds-home-box ds-home-search">
        <IconSearch aria-hidden className="h-5 w-5 shrink-0 text-ink-subtle" />
        <label htmlFor={inputId} className="sr-only">
          {t.label}
        </label>
        <input
          id={inputId}
          type="search"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.placeholder}
          className="ds-home-search-input"
        />
        <Button type="submit" variant="primary" size="sm" disabled={!typed}>
          {t.submit}
        </Button>
      </form>
      <p role="status" className="text-support text-ink-muted">
        {!typed ? t.hint : hits ? ptBR.palette.results(hits.length) : current && search.isError ? "" : t.searching}
      </p>
      {current && search.isError ? (
        <ErrorState description={t.error} onRetry={() => search.refetch()} />
      ) : null}
      {hits && hits.length > 0 ? (
        <FeedList
          label={t.results}
          items={hits.map((hit) => ({
            id: `${hit.kind}-${hit.id}`,
            href: searchHitHref(hit),
            name: hit.name,
            icon: KIND[hit.kind].icon,
            kind: KIND[hit.kind].kind,
            path: [KIND[hit.kind].path, hit.class_name].filter(Boolean).join(" / "),
          }))}
        />
      ) : null}
    </div>
  );
}
