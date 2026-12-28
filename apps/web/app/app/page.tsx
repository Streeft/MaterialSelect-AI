import { Suspense } from "react";
import { HomeFeed } from "@/components/home/HomeFeed";
import { HomeView } from "@/components/home/HomeView";
import { ListSkeleton } from "@/components/ui";
import { ServerPrefetch } from "@/lib/server/prefetch";

/** D-321: what "Sugeridos" reads and the shell does not, so the list arrives whole. */
const FEED_QUERIES = [
  [
    { key: ["notebooks", false], path: "/api/notebooks" },
    { key: ["studies"], path: "/api/selection/studies" },
  ],
];

/** The box to write in is on screen at once; only the list waits for its data. */
export default function HomePage() {
  return (
    <HomeView
      feed={
        <Suspense fallback={<ListSkeleton />}>
          <ServerPrefetch groups={FEED_QUERIES}>
            <HomeFeed />
          </ServerPrefetch>
        </Suspense>
      }
    />
  );
}
