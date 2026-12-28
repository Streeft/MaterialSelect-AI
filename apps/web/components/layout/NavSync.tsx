"use client";

import { useEffect } from "react";
import { useCurrentUser } from "@/lib/auth";
import { startNavSync } from "@/lib/navSync";

/** The menu's pins and recents on the account (D-322), once in the signed-in shell. Draws nothing. */
export function NavSync() {
  const userId = useCurrentUser().data?.id;
  useEffect(() => (userId === undefined ? undefined : startNavSync(userId)), [userId]);
  return null;
}
