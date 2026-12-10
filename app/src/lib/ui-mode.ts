/**
 * Basic or Expert: how much of Timon the interface shows (charter,
 * `mode-switch.md`). Basic keeps the essentials in the menu, pinned open;
 * Expert shows everything, the rail collapsed, as the product always shipped.
 *
 * The mode is a habit of the account, stored in its own layout row
 * (`sharedUiModeScope`) as `{ mode }`, and painted on `<html data-ui-mode>`
 * from the server render on, so the density never jumps after hydration.
 */

export type UiMode = 'basic' | 'expert';

/** Expert, so an account that never chose keeps the interface it had. */
export const DEFAULT_UI_MODE: UiMode = 'expert';

/** The attribute `<html>` carries, read by the density rules of `globals.css`. */
export const UI_MODE_ATTRIBUTE = 'data-ui-mode';

/**
 * The pages the menu keeps in Basic mode, by the path their `nav.item`
 * registers: Cockpit, Multichat, Agents, Projects, Workflows, Brain,
 * Notifications. Expert shows every entry, a plugin's included.
 */
export const BASIC_NAV_ROUTES: readonly string[] = ['/', '/multichat', '/agents', '/projects', '/workflows', '/brain', '/notifications'];

/**
 * Pages reached from a Basic page without being a menu entry of their own: a
 * conversation opens from Agents, the agent editor from anywhere. Leaving
 * them for the Cockpit when switching to Basic would lose what was open.
 */
const BASIC_REACHED_ROUTES: readonly string[] = ['/chat', '/edit'];

/** The mode a stored value names, or `null` when it names none. */
export function parseUiMode(value: unknown): UiMode | null {
  return value === 'basic' || value === 'expert' ? value : null;
}

/** The mode a stored row (`{ mode }`) holds, or `null`. */
export function uiModeOf(row: unknown): UiMode | null {
  return row && typeof row === 'object' ? parseUiMode((row as { mode?: unknown }).mode) : null;
}

function underRoute(pathname: string, route: string): boolean {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Whether a menu entry, by its path, shows in `mode`. */
export function isNavRouteShown(path: string, mode: UiMode): boolean {
  return mode === 'expert' || BASIC_NAV_ROUTES.includes(path);
}

/** Whether the page at `pathname` exists only in Expert mode. */
export function isExpertOnlyRoute(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return ![...BASIC_NAV_ROUTES, ...BASIC_REACHED_ROUTES].some((route) => underRoute(path, route));
}

/**
 * The entries the menu leaves out in `mode`: the ones the person hid, and in
 * Basic every page outside `BASIC_NAV_ROUTES`. Nothing is written: switching
 * back to Expert brings every entry back as it was.
 */
export function navHiddenForMode(hidden: readonly string[], present: Iterable<string>, mode: UiMode): string[] {
  if (mode === 'expert') return [...hidden];
  const out = new Set(hidden);
  for (const path of present) if (!isNavRouteShown(path, mode)) out.add(path);
  return [...out];
}

/**
 * Whether the rail is pinned open. A choice the person made (`pinned` in the
 * rail's row) always stands; without one, Basic opens pinned and Expert
 * collapsed (charter, `vertical-nav.md`).
 */
export function navPinnedForMode(row: unknown, mode: UiMode): boolean {
  const pinned = row && typeof row === 'object' ? (row as { pinned?: unknown }).pinned : undefined;
  return typeof pinned === 'boolean' ? pinned : mode === 'basic';
}

/**
 * The mode a key moves the switch to, or `null` for a key it ignores. Arrows
 * move to the other option and wrap, as in any radio group: with two options,
 * either arrow flips. Home and End reach the first and the last.
 */
export function uiModeForKey(mode: UiMode, key: string): UiMode | null {
  if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') return mode === 'basic' ? 'expert' : 'basic';
  if (key === 'Home') return 'basic';
  if (key === 'End') return 'expert';
  return null;
}
