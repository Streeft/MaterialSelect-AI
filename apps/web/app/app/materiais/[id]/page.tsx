import { ServerPrefetch, type ServerQuery } from "@/lib/server/prefetch";
import MaterialSheet from "./MaterialSheet";

/**
 * The reading-unit choice in the address (D-70). Same value as `UNITS_PARAM` in
 * `components/UnitPicker`, which is a client module and cannot be read from here.
 */
const UNITS_PARAM = "unidades";

/**
 * D-282: the material sheet arrives with the material in the HTML. The server asks for the sheet
 * as the screen reads it by default (no unit choice in the address, under the screen's own key
 * `["material", id, null]`) and the property list; with a unit choice, or anything unexpected,
 * the screen asks in the browser as before.
 */
export default async function MaterialPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const id = Number((await params).id);
  const units = (await searchParams)[UNITS_PARAM];
  const queries: ServerQuery[] = [{ key: ["properties"], path: "/api/properties" }];
  if (Number.isInteger(id) && id > 0 && units === undefined) {
    queries.push({ key: ["material", id, null], path: `/api/materials/${id}` });
  }
  return (
    <ServerPrefetch groups={[queries]}>
      <MaterialSheet />
    </ServerPrefetch>
  );
}
