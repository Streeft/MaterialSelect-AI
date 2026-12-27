"use client";

import { useState } from "react";
import { ptBR } from "@/lib/i18n";
import { ButtonGroup, ButtonGroupItem } from "@/components/ui";
import { IconSearch, IconSparkle } from "@/components/ui/icons";
import { HomeComposer } from "./HomeComposer";
import { HomeSearch } from "./HomeSearch";

const t = ptBR.home.modes;

/**
 * D-310: one box on the Início, with two things to do in it. The assistant
 * stays mounted while "Buscar" is on, so a half-written request (and a
 * proposal on screen) is still there on the way back.
 */
export function HomeBox() {
  const [mode, setMode] = useState<"ask" | "search">("ask");
  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <ButtonGroup label={t.label}>
          <ButtonGroupItem
            selected={mode === "ask"}
            label={t.ask}
            icon={<IconSparkle className="h-4 w-4" />}
            onClick={() => setMode("ask")}
          />
          <ButtonGroupItem
            selected={mode === "search"}
            label={t.search}
            icon={<IconSearch className="h-4 w-4" />}
            onClick={() => setMode("search")}
          />
        </ButtonGroup>
      </div>
      <div hidden={mode !== "ask"}>
        <HomeComposer />
      </div>
      {mode === "search" ? <HomeSearch /> : null}
    </div>
  );
}
