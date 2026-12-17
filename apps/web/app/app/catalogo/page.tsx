import { ServerPrefetch } from "@/lib/server/prefetch";
import CatalogView from "./CatalogView";
import { catalogQueryKey, catalogQueryPath, catalogQuestionFromSearch } from "./question";

/**
 * D-283: the catalogue arrives with the page of materials the address names in the HTML. The
 * server reads the address with the screen's own rules (`question.ts`), so it asks the API the
 * same question under the same key, and the lists the chips and the columns read beside it.
 * Anything it cannot answer the screen asks in the browser, as before.
 */
export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(name, value);
    // A repeated parameter: the browser's `URLSearchParams.get` keeps the first one.
    else if (Array.isArray(value) && value[0] !== undefined) params.set(name, value[0]);
  }
  const question = catalogQuestionFromSearch(params.toString());
  return (
    <ServerPrefetch
      groups={[
        [
          { key: catalogQueryKey(question), path: catalogQueryPath(question) },
          { key: ["classes"], path: "/api/classes" },
          { key: ["properties"], path: "/api/properties" },
        ],
      ]}
    >
      <CatalogView />
    </ServerPrefetch>
  );
}
