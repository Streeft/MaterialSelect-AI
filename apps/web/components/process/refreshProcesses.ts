import type { QueryClient } from "@tanstack/react-query";
import { MY_RECORDS_KEY } from "@/components/my-records/FavoriteButton";

/** Everything that lists or counts processes, after one of the reader's own changes (D-320). */
export function refreshProcesses(client: QueryClient): void {
  for (const queryKey of [
    ["processes"],
    ["process"],
    ["process-classes"],
    ["process-class"],
    ["process-matrix"],
    ["material"],
    ["chart"],
    MY_RECORDS_KEY,
  ]) {
    void client.invalidateQueries({ queryKey });
  }
}
