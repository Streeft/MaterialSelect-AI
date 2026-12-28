import type { ReactNode } from "react";
import Link from "next/link";
import { ptBR } from "@/lib/i18n";
import { Disclosure, InfoTip } from "@/components/ui";
import { Greeting } from "@/components/home/Greeting";
import { FirstUseGuide } from "@/components/home/FirstUseGuide";
import { HomeBox } from "@/components/home/HomeBox";
import { NewMenu } from "@/components/home/NewMenu";

const t = ptBR.home;

/**
 * The four steps of the method, each one a door into the wizard at that step.
 *
 * The home page is where someone who has never heard of Ashby arrives, so the
 * method is the page: function, constraints, objective, results, in that order
 * and with the reason each one exists.
 */
const STEPS = [
  { href: "/app/selecao?etapa=funcao", label: t.stepFunction, hint: t.stepFunctionHint },
  { href: "/app/selecao?etapa=objetivo", label: t.stepObjective, hint: t.stepObjectiveHint },
  { href: "/app/selecao?etapa=restricoes", label: t.stepConstraints, hint: t.stepConstraintsHint },
  { href: "/app/selecao?etapa=resultados", label: t.stepResults, hint: t.stepResultsHint },
];

/** The Início; the page gives it the list, already filled by the server (D-321). */
export function HomeView({ feed }: { feed: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* D-86: one thing to do first, said once. D-195: it is a box to write in,
          the way a Google app starts, and the study opens with it filled in. */}
      <section aria-labelledby="home-title" className="mx-auto w-full max-w-3xl space-y-4 lg:pt-6">
        <div className="flex flex-col items-center gap-1 text-center">
          {/* D-310: on a wide screen "Novo" is the first thing in the menu. */}
          <div className="self-end lg:hidden">
            <NewMenu />
          </div>
          <Greeting />
          <div className="flex items-center gap-1">
            <h1 id="home-title" className="text-display text-ink">
              {t.composer.title}
            </h1>
            <InfoTip label={t.composer.title}>{t.lead}</InfoTip>
          </div>
        </div>
        <HomeBox />
      </section>

      {feed}

      <FirstUseGuide />

      {/* The method, one click away rather than the first thing on the page:
          each step is still a door into the wizard at that step. */}
      <Disclosure summary={t.methodDisclosure}>
        <p className="mb-3 text-body text-ink-muted">{t.methodHint}</p>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.href}>
              <Link
                href={step.href}
                data-interactive="true"
                className="msds-card flex h-full flex-col gap-1 p-4"
              >
                <span className="text-caption font-semibold text-brand-700">
                  {i + 1}
                </span>
                <span className="text-body font-medium text-ink">{step.label}</span>
                <span className="text-caption text-ink-muted">{step.hint}</span>
              </Link>
            </li>
          ))}
        </ol>
      </Disclosure>

    </div>
  );
}
