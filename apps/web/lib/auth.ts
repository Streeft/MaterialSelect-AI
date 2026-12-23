"use client";

import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "./api";

/**
 * A 401 here means "logged out", not "transient failure" — retrying would only
 * delay the redirect to /entrar that AuthGate does the moment this settles.
 *
 * `retryOnMount` is the gate's alone (D-301). Everyone else only reads the answer: the menu on the
 * failure screen asking again put the gate back to loading, which removed the menu, for ever.
 */
export function useCurrentUser(options?: { retryOnMount?: boolean }) {
  return useQuery({
    queryKey: ["me"],
    queryFn: getCurrentUser,
    retry: false,
    retryOnMount: options?.retryOnMount ?? false,
  });
}
