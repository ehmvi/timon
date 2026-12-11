'use client';

/**
 * The pages the search box lists, from the navigation's own registry: every
 * `nav.item` entry that carries a path, the product's, a plugin's and the
 * named arrangements alike, hidden from the menu or not.
 *
 * Shaped as the frame's `useNavDestinations()` gives them
 * (`{ id, href, label, group, icon }`, `work/worklist/build-contract.md`):
 * when the frame's branch is merged, `useSearchPages` reads that hook and the
 * tables below go. Until then the words come from where the menu takes them:
 * the label key a product entry registered with, the name a person gave an
 * arrangement, and for any other entry (a third-party plugin paints its own
 * link) the text it paints, read by `NavLabelProbe` the way the menu's editor
 * reads it (`nav-items.tsx`, `EntryRow`).
 */
import { useMemo, useSyncExternalStore } from 'react';
import {
  Bell, Blocks, Bot, Brain, FolderKanban, History, KanbanSquare, LayoutDashboard, MessagesSquare, PanelsTopLeft, Plug,
  Puzzle, Sparkles, SquareTerminal, Waypoints, Workflow, Zap, type LucideIcon,
} from 'lucide-react';
import { useSlotEntries } from '@/lib/plugin-host/render';
import type { SlotEntry } from '@/lib/plugin-host/slots';
import { isNavPath } from '@/lib/nav-order';
import { navLabelKeyOf } from '@/plugins-client/nav';
import { ARRANGEMENT_ROUTE, arrangementHref } from '@/lib/island-arrangements';
import { arrangementsState, subscribeArrangements, type ArrangementsState } from '@/lib/island-arrangements-store';
import { t } from '@/lib/i18n';
import type { UiMode } from '@/lib/ui-mode';
import { useUiMode } from '@/components/ui-mode-provider';

export type PageGroup = 'work' | 'agents' | 'automation' | 'knowledge' | 'system';

export type SearchPage = { id: string; href: string; label: string; group: PageGroup; icon: LucideIcon };

/** The five groups of the sidebar (direction F4), by route. The frame owns the real table. */
const PAGE_GROUPS: Readonly<Record<string, PageGroup>> = {
  '/': 'work', '/kanban': 'work', '/projects': 'work', '/multichat': 'work', [ARRANGEMENT_ROUTE]: 'work',
  '/agents': 'agents', '/bots': 'agents', '/capabilities': 'agents',
  '/triggers': 'automation', '/workflows': 'automation', '/dreams': 'automation',
  '/brain': 'knowledge',
  '/activity': 'system', '/notifications': 'system', '/terminal': 'system', '/plugins': 'system',
};

const PAGE_ICONS: Readonly<Record<string, LucideIcon>> = {
  '/': LayoutDashboard, '/kanban': KanbanSquare, '/projects': FolderKanban, '/multichat': MessagesSquare,
  '/agents': Waypoints, '/bots': Bot, '/capabilities': Plug, '/triggers': Zap, '/workflows': Workflow,
  '/dreams': Sparkles, '/brain': Brain, '/activity': History, '/notifications': Bell, '/terminal': SquareTerminal, '/plugins': Blocks,
  [ARRANGEMENT_ROUTE]: PanelsTopLeft,
};

/** The longest route of `table` that `href` is or sits under. */
function byRoute<T>(table: Readonly<Record<string, T>>, href: string): T | undefined {
  let best: string | null = null;
  for (const route of Object.keys(table)) {
    const match = route === '/' ? href === '/' : href === route || href.startsWith(`${route}/`);
    if (match && (best === null || route.length > best.length)) best = route;
  }
  return best === null ? undefined : table[best];
}

/** A plugin's page lands in the group of its path, System when unknown (F4). */
export function pageGroupOf(href: string): PageGroup {
  return byRoute(PAGE_GROUPS, href) ?? 'system';
}

export function pageIconOf(href: string): LucideIcon {
  return byRoute(PAGE_ICONS, href) ?? Puzzle;
}

// ── Labels painted by the entries themselves ─────────────────────────────

let probed: ReadonlyMap<string, string> = new Map();
let probedVersion = 0;
const probeListeners = new Set<() => void>();

/** Called by `NavLabelProbe` with the text an entry paints. */
export function setProbedNavLabel(href: string, label: string): void {
  if (!label || probed.get(href) === label) return;
  probed = new Map(probed).set(href, label);
  probedVersion += 1;
  for (const listener of probeListeners) listener();
}

function subscribeProbed(listener: () => void): () => void {
  probeListeners.add(listener);
  return () => { probeListeners.delete(listener); };
}

/**
 * The label of an entry from what the registry knows, without painting it;
 * `null` when only the entry knows. Given `mode`, the name the menu shows in
 * that mode (`/` is Home in Basic, Cockpit in Expert).
 */
export function knownNavLabel(href: string, arrangements: Pick<ArrangementsState, 'arrangements'>, mode?: UiMode): string | null {
  const own = arrangements.arrangements.find((a) => arrangementHref(a.id) === href);
  if (own) return own.name;
  // Exact only: `navLabelKeyOf` answers for a route under an entry too, and
  // would name a plugin's `/kanban/x` after the Kanban.
  const key = navLabelKeyOf(href);
  const parent = href.slice(0, Math.max(1, href.lastIndexOf('/')));
  if (key && (href === '/' || navLabelKeyOf(parent) !== key)) return t(navLabelKeyOf(href, mode) ?? key);
  return null;
}

/**
 * The pages of `entries`, in the registry's order. An entry whose label is
 * known nowhere yet reads as its path until its probe answers.
 */
export function pagesOf(
  entries: readonly Pick<SlotEntry, 'key'>[],
  label: (href: string) => string | null,
): SearchPage[] {
  const seen = new Set<string>();
  return entries.flatMap((entry) => {
    const href = entry.key;
    if (!href || !isNavPath(href) || seen.has(href)) return [];
    seen.add(href);
    return [{ id: `page:${href}`, href, label: label(href) ?? href, group: pageGroupOf(href), icon: pageIconOf(href) }];
  });
}

/** The entries whose label only their own painting says: what `NavLabelProbe` renders. */
export function useUnnamedNavEntries(): SlotEntry[] {
  const entries = useSlotEntries('nav.item');
  const arrangements = useSyncExternalStore(subscribeArrangements, arrangementsState, arrangementsState);
  return useMemo(
    () => entries.filter((entry) => entry.key && isNavPath(entry.key) && knownNavLabel(entry.key, arrangements) === null),
    [entries, arrangements],
  );
}

export function useSearchPages(): SearchPage[] {
  const entries = useSlotEntries('nav.item');
  const arrangements = useSyncExternalStore(subscribeArrangements, arrangementsState, arrangementsState);
  const version = useSyncExternalStore(subscribeProbed, () => probedVersion, () => 0);
  const { mode } = useUiMode();
  return useMemo(() => {
    void version;
    return pagesOf(entries, (href) => knownNavLabel(href, arrangements, mode) ?? probed.get(href) ?? null);
  }, [entries, arrangements, version, mode]);
}
