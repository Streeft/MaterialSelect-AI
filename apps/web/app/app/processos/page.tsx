import { ServerPrefetch } from "@/lib/server/prefetch";
import ProcessesView from "./ProcessesView";

/**
 * D-282: the process list arrives in the HTML. The server asks the two lists the screen opens
 * with, under its keys; the capability matrix depends on what the reader picks and stays in the
 * browser.
 */
export default function ProcessesPage() {
  return (
    <ServerPrefetch
      groups={[
        [
          { key: ["process-classes"], path: "/api/processes/classes" },
          { key: ["processes"], path: "/api/processes" },
        ],
      ]}
    >
      <ProcessesView />
    </ServerPrefetch>
  );
}
