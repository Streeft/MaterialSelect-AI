"use client";

import { ptBR } from "@/lib/i18n";
import { LayoutBlocks } from "@/components/dashboard/OverviewBlocks";
import { CatalogNews } from "./CatalogNews";
import { FirstUseGuide } from "./FirstUseGuide";
import { PinnedMaps } from "./PinnedMaps";
import { RecentRecords } from "./RecentRecords";
import { ResumeWork } from "./ResumeWork";
import { SavedStudies } from "./SavedStudies";
import { TaskShortcuts } from "./TaskShortcuts";

const t = ptBR.home;
const names = t.blocks.names;

/**
 * D-232b (F6): everything under the composer is a block the reader moves and
 * hides — Notion's home, the dashboard's blocks (D-209). The arrangement is the
 * account's `inicio` layout row; a block with nothing to show (no draft to
 * resume, no pinned map) says so in one line instead of a large empty state. The composer stays first and fixed: it
 * is the page's one primary action (D-195), not a block among others.
 */
export function HomeBlocks() {
  return (
    <LayoutBlocks
      scope="inicio"
      label={t.blocks.label}
      hint={t.blocks.hint}
      resetLabel={t.blocks.reset}
      emptyLabel={t.blocks.empty}
      customise={{ open: t.blocks.customise, close: t.blocks.customiseDone }}
      blocks={[
        { id: "retomar", name: names.retomar, node: <ResumeWork /> },
        { id: "guia", name: names.guia, node: <FirstUseGuide /> },
        { id: "recentes", name: names.recentes, node: <RecentRecords /> },
        { id: "estudos", name: names.estudos, node: <SavedStudies /> },
        { id: "atalhos", name: names.atalhos, node: <TaskShortcuts /> },
        { id: "novidades", name: names.novidades, node: <CatalogNews /> },
        { id: "mapas", name: names.mapas, node: <PinnedMaps /> },
      ]}
    />
  );
}
