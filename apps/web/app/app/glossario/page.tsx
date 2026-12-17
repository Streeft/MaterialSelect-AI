import { GLOSSARY_QUERY_KEY } from "@/lib/glossary";
import { ServerPrefetch } from "@/lib/server/prefetch";
import GlossaryView from "./GlossaryView";

/**
 * D-282: the glossary arrives with its entries in the HTML. The server asks the same two lists
 * the screen reads (`GlossaryView`), under the same keys; if it cannot, the screen asks for them
 * in the browser as before.
 */
export default function GlossaryPage() {
  return (
    <ServerPrefetch
      groups={[
        [
          { key: GLOSSARY_QUERY_KEY, path: "/api/glossario" },
          { key: ["properties"], path: "/api/properties" },
        ],
      ]}
    >
      <GlossaryView />
    </ServerPrefetch>
  );
}
