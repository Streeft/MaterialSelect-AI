import type { ComponentType, SVGProps } from "react";
import Link from "next/link";

export interface FeedItem {
  /** Unique in its list; an address can appear twice (a map as "last" and as pinned). */
  id: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  name: string;
  /** Where it lives ("Catálogo / Metais"). */
  path: string;
  /** Why it is on the list, in words. */
  reason?: string;
  /** What kind of thing it is ("Material", "Estudo"). */
  kind: string;
}

/**
 * D-310: the one row of the Início's lists. Icon, name over its path, the
 * reason it is here and its kind: enough to tell two rows apart without
 * opening them, in the height of one line of a table. The whole row is one
 * link, so it opens in a new tab as any address does. On a phone the reason
 * goes under the name instead of being cut.
 */
export function FeedList({ items, label }: { items: readonly FeedItem[]; label: string }) {
  return (
    <ul aria-label={label} className="ds-feed">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.id}>
            <Link href={item.href} className="ds-feed-row">
              <Icon aria-hidden className="ds-feed-icon" />
              <span className="ds-feed-main">
                <span className="ds-feed-name">{item.name}</span>
                <span className="ds-feed-path">{item.path}</span>
              </span>
              <span className="ds-feed-reason">{item.reason}</span>
              <span className="ds-feed-kind">{item.kind}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
