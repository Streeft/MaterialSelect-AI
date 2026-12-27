"use client";

import { useQuery } from "@tanstack/react-query";
import { getDepthProfiles } from "@/lib/api";
import { DEFAULT_DEPTH_LEVEL, DEPTH_MEMORY_KEY, parseDepthLevel } from "@/lib/depth";
import { ptBR } from "@/lib/i18n";
import { useLocalString } from "@/lib/localStore";

const t = ptBR.depth;

/**
 * D-312: "Nível 2" beside a tool that is above the level the reader last chose
 * on this device. A note, not a gate: the tool stays in the menu and opens. The
 * level of each tool is declared by the server (D-127). Someone who never chose
 * a level, or chose the full one, sees no tag and asks nothing of the server.
 */
export function ToolLevelTag({ href }: { href: string }) {
  const level = parseDepthLevel(useLocalString(DEPTH_MEMORY_KEY));
  const profiles = useQuery({
    queryKey: ["depth-profiles"],
    queryFn: () => getDepthProfiles(),
    enabled: level < DEFAULT_DEPTH_LEVEL,
    staleTime: Infinity,
  });
  const min = profiles.data?.tool_min_level[href];
  if (level === DEFAULT_DEPTH_LEVEL || min === undefined || min <= level) return null;
  return (
    <span className="ml-auto shrink-0 text-2xs text-rail-ink-muted" title={t.toolTagHint(min)}>
      {t.toolTag(min)}
    </span>
  );
}
