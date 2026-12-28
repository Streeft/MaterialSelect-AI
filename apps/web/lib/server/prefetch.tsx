import { cookies, headers } from "next/headers";
import { dehydrate, HydrationBoundary, QueryClient, type QueryKey } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * D-282 (C2 of the UX plan): reading pages that arrive with their content in the HTML.
 *
 * Every screen under /app is a client component behind `AuthGate`, so the first HTML used to be
 * "Verificando sessão…" and the content only came after the JavaScript, the session check and the
 * page's own requests. Here the Next server asks the API for the same answers, with the reader's
 * session cookie, and hands them to TanStack Query through `HydrationBoundary`: the client
 * components then render already filled, on the server and in the browser alike.
 *
 * Nothing here is required for a page to work. A missing API address, a refusal, a slow answer
 * (`SERVER_FETCH_TIMEOUT_MS`) or any error simply leaves the query out, and the page fetches it
 * in the browser exactly as before. A navigation inside the app (an RSC request) skips the server
 * fetch: the browser's cache already serves it, and a server round trip would only delay it.
 *
 * Server-only: it reads the request's cookies and headers.
 */

/** The session cookie the API sets (`apps/api/app/dependencies.py`). The only one forwarded. */
const SESSION_COOKIE = "msai_session";

/**
 * Longer than this, the page goes without the data and the browser asks for it. Long enough for
 * the API and the database to wake up (D-319): giving up at 1.5 s made the browser start over,
 * one request after the other, and the first opening took twice as long (D-321).
 */
export const SERVER_FETCH_TIMEOUT_MS = 3000;

/**
 * Where the server reaches the API: the proxy target in production (the browser goes through the
 * frontend's own `/api/*`, so `NEXT_PUBLIC_API_URL` is empty there), the public URL elsewhere.
 * `null` when neither is an absolute http(s) address.
 */
export function serverApiBase(
  env: { API_PROXY_TARGET?: string; NEXT_PUBLIC_API_URL?: string } = {
    API_PROXY_TARGET: process.env.API_PROXY_TARGET,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
): string | null {
  for (const raw of [env.API_PROXY_TARGET, env.NEXT_PUBLIC_API_URL]) {
    const value = raw?.trim();
    if (value && /^https?:\/\//i.test(value)) return value.replace(/\/$/, "");
  }
  return null;
}

/** One query to warm: the client's key, and the API path that answers it. */
export interface ServerQuery {
  key: QueryKey;
  path: string;
}

/** A client-side navigation (RSC request) rather than a document load. */
async function isClientNavigation(): Promise<boolean> {
  const h = await headers();
  return h.get("rsc") === "1" || h.has("next-router-prefetch");
}

/** The answer of one GET, or `undefined` for anything but a timely 200 with JSON. */
export async function serverGet<T>(
  path: string,
  { base = serverApiBase(), session }: { base?: string | null; session?: string } = {},
): Promise<T | undefined> {
  if (!base || !session) return undefined;
  try {
    const res = await fetch(`${base}${path}`, {
      headers: {
        Accept: "application/json",
        Cookie: `${SESSION_COOKIE}=${session}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

/**
 * Fetches the queries on the server and returns their answers ready for the client cache.
 * Groups run one after the other, and the queries inside a group at the same time; a group runs
 * only if every query before it was answered (the subscription is asked only with a session).
 */
export async function prefetchQueries(
  groups: ServerQuery[][],
): Promise<ReturnType<typeof dehydrate> | null> {
  if (await isClientNavigation()) return null;
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  const base = serverApiBase();
  if (!session || !base) return null;
  const client = new QueryClient();
  for (const group of groups) {
    const answers = await Promise.all(group.map((q) => serverGet(q.path, { base, session })));
    let missing = false;
    group.forEach((q, i) => {
      const data = answers[i];
      if (data === undefined) missing = true;
      else client.setQueryData(q.key, data);
    });
    // A later group depends on this one (the subscription on the session): stop at the first gap.
    if (missing) break;
  }
  const state = dehydrate(client);
  return state.queries.length > 0 ? state : null;
}

/** Renders `children` with the server's answers already in the client cache. */
export async function ServerPrefetch({
  groups,
  children,
}: {
  groups: ServerQuery[][];
  children: ReactNode;
}) {
  const state = await prefetchQueries(groups);
  if (!state) return <>{children}</>;
  return <HydrationBoundary state={state}>{children}</HydrationBoundary>;
}
