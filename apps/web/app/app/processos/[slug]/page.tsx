import { ServerPrefetch } from "@/lib/server/prefetch";
import ProcessView from "./ProcessView";

/** D-282: the process sheet arrives in the HTML, under the screen's own key `["process", slug]`. */
export default async function ProcessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <ServerPrefetch groups={[[{ key: ["process", slug], path: `/api/processes/${encodeURIComponent(slug)}` }]]}>
      <ProcessView />
    </ServerPrefetch>
  );
}
