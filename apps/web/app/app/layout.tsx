import { Suspense } from "react";
import { AgentBubble } from "@/components/agent/AgentBubble";
import { AgentProvider } from "@/components/agent/AgentContext";
import { AgentPanel } from "@/components/agent/AgentPanel";
import { AuthGate } from "@/components/auth/AuthGate";
import { AppearanceSync } from "@/components/layout/AppearanceSync";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { DocumentTitle } from "@/components/layout/DocumentTitle";
import { GlobalSearchButton } from "@/components/layout/GlobalSearch";
import { KeyboardShortcuts } from "@/components/layout/KeyboardShortcuts";
import { NavSync } from "@/components/layout/NavSync";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { Tray } from "@/components/tray/Tray";
import { TrayButton } from "@/components/tray/TrayButton";
import { AnnouncerProvider } from "@/components/ui/Announcer";
import { SnackbarProvider } from "@/components/ui/Snackbar";
import { LoadingState } from "@/components/ui";
import { ptBR } from "@/lib/i18n";
import { ServerPrefetch } from "@/lib/server/prefetch";

/**
 * The authenticated app shell: everything that used to live directly under
 * the root layout's <body>, now scoped to /app so `/` (the public vitrine,
 * Task 6) never sees AuthGate or the sidebar. AuthGate has to be
 * here, not at the root: it is what gates access, and leaving it at the root
 * would keep the vitrine behind login.
 */
/**
 * D-282: what the shell reads, asked on the server with the reader's cookie, so the gate opens in
 * the first HTML instead of showing "Verificando sessão…" (`lib/server/prefetch`). Not only the
 * session and the subscription: the queries the shell shares with the pages (the menu's
 * "Meus registros", the tray). Left to the browser, one of them answers while a page is still
 * hydrating, and the page meets data its server HTML did not have. All at once: with a session
 * that is no longer valid they all fail, and the gate works as before. The AI status stays in the
 * browser: it does not depend on the reader, and the E2E suite switches the agent off by answering
 * it there (`withAgentOff`); `e2e/hidratacao.spec.ts` guards that no screen trips on it.
 */
const SHELL_QUERIES = [
  [
    { key: ["me"], path: "/api/auth/me" },
    { key: ["billing-status"], path: "/api/billing/status" },
    { key: ["my-records"], path: "/api/my-records" },
    { key: ["tray"], path: "/api/tray" },
  ],
];

/**
 * D-321: on screen while the server asks for the shell. Without it the browser stays on a
 * blank page until the slowest of those answers, which after an idle spell is seconds.
 */
function Opening() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <p className="text-title font-semibold text-ink">{ptBR.appName}</p>
      <LoadingState label={ptBR.ui.opening} />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Opening />}>
    <ServerPrefetch groups={SHELL_QUERIES}>
    <AuthGate>
      <SnackbarProvider>
      <AnnouncerProvider>
      {/* D-266: the conversation bubble — screens register their tool in it. */}
      <AgentProvider>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand focus:px-3 focus:py-2 focus:text-body focus:font-medium focus:text-brand-fg"
        >
          {ptBR.ui.skipToContent}
        </a>
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          {/* D-129: M3's "search app bar" — global search is the one function that
              is always reachable, so it sits above the content on every screen.
              D-206: from lg up; below, the top app bar carries it as an icon.
              The dialog is a portal, so it opens from there too. */}
          <div className="sticky top-0 z-20 hidden border-b border-line-divider bg-page/90 px-4 py-2 backdrop-blur sm:px-6 lg:top-0 lg:block lg:px-8">
            <div className="mx-auto flex w-full max-w-screen-2xl items-center gap-3">
              <div className="flex min-w-0 flex-1 justify-center">
                <GlobalSearchButton />
              </div>
              {/* D-258: what the reader is carrying, one click away on every screen. */}
              <span>
                <TrayButton />
              </span>
            </div>
          </div>
          <OfflineBanner />
          {/* D-80: 1536 px, not 1152. A data screen at 1920 left a third of the
              window blank beside a map squeezed to 1100 px; prose keeps its
              own measure through `max-w-prose` where it appears. */}
          <main
            id="conteudo"
            tabIndex={-1}
            className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
          >
            <RouteTransition>{children}</RouteTransition>
          </main>
        </div>
      </div>
      <KeyboardShortcuts />
      {/* D-258: the tray's panel and its drop zone, once for the whole app. */}
      <Tray />
      {/* D-266: the bubble and its panel, once for the whole app; hidden unless AGENT_ENABLED. */}
      <AgentBubble />
      <AgentPanel />
      {/* D-249: the colour, contrast, motion and rail follow the reader across devices. */}
      <AppearanceSync />
      {/* D-322: so do the menu's pins and recents. */}
      <NavSync />
      {/* D-207: the tab title per page, and the menu's "Recentes". */}
      <DocumentTitle />
      <BottomNav />
      </AgentProvider>
      </AnnouncerProvider>
      </SnackbarProvider>
    </AuthGate>
    </ServerPrefetch>
    </Suspense>
  );
}
