'use client';

/**
 * Helper for a module registering a main-nav entry.
 *
 * The zone check is kept identical to the hard-coded list it replaces: a
 * zone hidden in `timon.config.json` (editorial choice) or whose module is
 * off (technical) simply never registers. Ordering is explicit — see
 * `RegisterOptions.order`.
 */

import type { LucideIcon } from 'lucide-react';
import { NavLink, type NavBadge } from '@/components/nav-link';
import { isNavSurfaceAllowed } from '@/lib/capabilities';
import { useUiMode } from '@/components/ui-mode-provider';
import type { UiMode } from '@/lib/ui-mode';
import type { BundledClientContext } from './types';

/**
 * Rank where the secondary group starts — what used to be the "More"
 * dropdown, then the block under the divider. Entries keep their own
 * numbers; only the boundary is shared.
 */
export const NAV_SECONDARY_ORDER = 200;

export type NavEntry = {
  href: string;
  labelKey: string;
  /** The label in Basic mode, when the page is named otherwise there (`/`: Home, not Cockpit). */
  basicLabelKey?: string;
  icon: LucideIcon;
  order: number;
  /** Zone id (plan §3.6). Absent = only `ui.hidden` can take it away. */
  zone?: string;
  /** Extra routes that light this entry (a route with no menu entry of its own). */
  activeRoutes?: readonly string[];
  /**
   * A hook giving the entry's count (unread, waiting). Called on every render
   * of the entry, so it must be cheap: a light request refreshed by the
   * module's events, never a poll of the full list.
   */
  useBadge?: () => NavBadge | undefined;
};

/** Label key of each registered entry, by route: what the island workspace names the route's tab. */
const labelKeys = new Map<string, string>();
/** The Basic label key of an entry named otherwise in Basic (`/`: Home, not Cockpit). */
const basicLabelKeys = new Map<string, string>();

/**
 * Label key of the nav entry for `pathname` (longest matching route), or
 * `null`. Given `mode`, an entry named otherwise in Basic answers with that name.
 */
export function navLabelKeyOf(pathname: string, mode?: UiMode): string | null {
  let best: string | null = null;
  for (const href of labelKeys.keys()) {
    const match = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
    if (match && (!best || href.length > best.length)) best = href;
  }
  if (!best) return null;
  return (mode === 'basic' ? basicLabelKeys.get(best) : undefined) ?? labelKeys.get(best) ?? null;
}

export function registerNavItem(ctx: BundledClientContext, entry: NavEntry): void {
  if (entry.zone && !ctx.zoneVisible(entry.zone)) return;
  if (!isNavSurfaceAllowed(ctx.caps, entry.href, ctx.id)) return;
  const { href, labelKey, basicLabelKey, icon, activeRoutes, useBadge } = entry;
  labelKeys.set(href, labelKey);
  if (basicLabelKey) basicLabelKeys.set(href, basicLabelKey);
  // Two components rather than one calling `useBadge` when present: a hook
  // is never called conditionally, even on a condition fixed at registration.
  const Item = useBadge
    ? function ModuleNavItem({ shown = labelKey }: { shown?: string } = {}) {
      return <NavLink href={href} labelKey={shown} icon={icon} activeRoutes={activeRoutes} badge={useBadge()} />;
    }
    : function ModuleNavItem({ shown = labelKey }: { shown?: string } = {}) {
      return <NavLink href={href} labelKey={shown} icon={icon} activeRoutes={activeRoutes} />;
    };
  // Only an entry named otherwise in Basic reads the mode, for the same reason.
  const Entry = basicLabelKey
    ? function ModeNavItem() {
      return <Item shown={useUiMode().mode === 'basic' ? basicLabelKey : labelKey} />;
    }
    : Item;
  // `key` is the path: what a person's menu order refers to (`lib/nav-order.ts`).
  ctx.register({ slot: 'nav.item', key: href, order: entry.order }, Entry);
}
