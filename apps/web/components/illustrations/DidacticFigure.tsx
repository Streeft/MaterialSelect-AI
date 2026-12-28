"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, useResolvedTheme } from "@/components/ui";
import { prefersReducedMotion, subscribeAppearance } from "@/lib/appearance";
import { cn } from "@/lib/cn";
import { ptBR } from "@/lib/i18n";

const t = ptBR.illustrations;

/** The clips in `public/ilustracoes`, with the box each one keeps while it loads. */
const CLIPS = {
  "cristal-ccc": { width: 720, height: 720 },
  "cristal-cfc": { width: 720, height: 720 },
  "cristal-hc": { width: 720, height: 720 },
  "cristal-diamante": { width: 720, height: 720 },
  tracao: { width: 1020, height: 1350 },
  sanduiche: { width: 1440, height: 1080 },
  fundicao: { width: 960, height: 720 },
  forjamento: { width: 960, height: 720 },
  injecao: { width: 960, height: 540 },
  torneamento: { width: 960, height: 720 },
  extrusao: { width: 960, height: 720 },
  laminacao: { width: 960, height: 720 },
  solda: { width: 960, height: 720 },
  filamento: { width: 960, height: 720 },
} as const;

type ClipName = keyof typeof CLIPS;

/** A figure: its clips, what it shows and how wide it may get. */
const FIGURES = {
  metais: { clips: ["cristal-ccc", "cristal-cfc", "cristal-hc"], size: "max-w-3xl" },
  ceramicas: { clips: ["cristal-diamante"], size: "max-w-60" },
  tracao: { clips: ["tracao"], size: "max-w-60" },
  sanduiche: { clips: ["sanduiche"], size: "max-w-sm" },
  fundicao: { clips: ["fundicao"], size: "max-w-md" },
  forjamento: { clips: ["forjamento"], size: "max-w-md" },
  injecao: { clips: ["injecao"], size: "max-w-md" },
  torneamento: { clips: ["torneamento"], size: "max-w-md" },
  extrusao: { clips: ["extrusao"], size: "max-w-md" },
  laminacao: { clips: ["laminacao"], size: "max-w-md" },
  solda: { clips: ["solda"], size: "max-w-md" },
  filamento: { clips: ["filamento"], size: "max-w-md" },
} as const satisfies Record<string, { clips: readonly ClipName[]; size: string }>;

export type FigureName = keyof typeof FIGURES;

function subscribeMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  const unsubscribe = subscribeAppearance(onChange);
  return () => {
    media.removeEventListener("change", onChange);
    unsubscribe();
  };
}
/** The server cannot know the choice, so it starts still. */
const stillOnServer = () => true;

/**
 * A 3D didactic illustration (D-315): a silent loop, never a result. It carries
 * no value, scale or dimension, and says "Ilustração, fora de escala" beside it.
 *
 * It plays by itself only while on screen, and never for a reader who asked for
 * less motion: that reader sees the still image and may start it. The button is
 * always there, because a loop longer than five seconds must be stoppable
 * (WCAG 2.2.2). Nothing but the still image loads until the clip plays.
 */
export function DidacticFigure({ name, className }: { name: FigureName; className?: string }) {
  const { clips, size } = FIGURES[name];
  const theme = useResolvedTheme();
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion, stillOnServer);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const root = useRef<HTMLElement>(null);
  const playing = choice ?? !reduced;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      setVisible(entries[entries.length - 1]?.isIntersecting ?? false);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const videos = root.current?.querySelectorAll("video") ?? [];
    for (const video of videos) {
      // A refused or failed play leaves the still image, which is a full answer.
      if (playing && visible) void video.play()?.catch(() => {});
      else if (!video.paused) video.pause();
    }
  }, [playing, visible, theme]);

  const suffix = theme === "dark" ? "escuro" : "claro";
  return (
    <figure ref={root} className={cn("flex flex-col gap-2", size, className)}>
      <div className={cn("grid gap-3", clips.length > 1 && "sm:grid-cols-3")}>
        {clips.map((clip) => (
          <div key={clip} className="flex min-w-0 flex-col gap-1">
            {/* The clips have the page colour of each theme baked in, hence `bg-page`. */}
            <video
              // A new theme is a new source, and a <video> only reads it on mount.
              key={suffix}
              aria-label={t.clips[clip]}
              poster={`/ilustracoes/${clip}.webp`}
              width={CLIPS[clip].width}
              height={CLIPS[clip].height}
              className="h-auto w-full rounded-control bg-page"
              loop
              muted
              playsInline
              preload="none"
              disablePictureInPicture
            >
              <source src={`/ilustracoes/${clip}-${suffix}.webm`} type="video/webm" />
              <source src={`/ilustracoes/${clip}-${suffix}.mp4`} type="video/mp4" />
            </video>
            {clips.length > 1 ? (
              <p aria-hidden className="text-center text-caption text-ink">
                {t.clips[clip]}
              </p>
            ) : null}
          </div>
        ))}
      </div>
      <figcaption className="text-caption text-ink-muted">
        {t.captions[name]} {t.notice}
      </figcaption>
      <Button size="sm" variant="ghost" className="self-start" onClick={() => setChoice(!playing)}>
        {playing ? t.pause : t.play}
      </Button>
    </figure>
  );
}
