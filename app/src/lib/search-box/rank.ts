/**
 * What the search box lists (Worklist direction, C1), as pure functions: the
 * component gathers the items, this file ranks and groups them.
 *
 * The scoring is deliberately simple. A query that starts the name beats one
 * that starts a word of it, which beats one found inside it; a query of
 * several words matches when each word is found in the name or in what the
 * item answers to besides (its place, its description). Accents and case are
 * ignored, as the Settings search ignores them.
 */
import { normalizeSearchText } from '@/lib/settings-search';
import type { KeyId } from '@/lib/keys';

export type SearchKind = 'page' | 'action' | 'agent' | 'project' | 'work' | 'settingsTab' | 'setting' | 'key';

export type SearchItem = {
  /** Unique among all items: `<kind>:<id>`. */
  id: string;
  kind: SearchKind;
  /** The name, at `text-title`. */
  label: string;
  /** Where it belongs, at `text-label` muted: its group, its agent, its Settings tab. */
  where: string;
  /** What the item also answers to, never shown: a description, a slug. */
  keywords?: readonly string[];
  /** The key that does the same, shown at the right of the row. */
  key?: KeyId;
  /**
   * Score given when the text does not match: the item was found by an index
   * of its own (the Settings search reads hidden keywords this file never sees,
   * the daemon reads a task's description).
   */
  floor?: number;
};

/** A titled group of the list. `id` names its title (`searchBox.section.<id>`). */
export type SearchSection = { id: string; items: SearchItem[] };

export type SearchSources = {
  actions: readonly SearchItem[];
  pages: readonly SearchItem[];
  agents: readonly SearchItem[];
  /** Work items, most recent first. */
  work: readonly SearchItem[];
  projects: readonly SearchItem[];
  /** Tabs and single settings, already found by the Settings search for this query. */
  settings: readonly SearchItem[];
};

/** The prefix that keeps only the actions, as in a command palette. */
export const ACTIONS_PREFIX = '>';

/** How many rows of recent work the box shows at rest. */
export const RECENT_AT_REST = 5;

/** How a term sits in a text: 3 starts it, 2 starts one of its words, 1 is inside, 0 absent. */
export function matchRank(term: string, text: string): 0 | 1 | 2 | 3 {
  if (!term) return 0;
  const hay = normalizeSearchText(text);
  const needle = normalizeSearchText(term);
  if (hay.startsWith(needle)) return 3;
  // A word starts after anything that is not a letter or a digit (space, dash, slash, dot).
  for (let i = hay.indexOf(needle); i > 0; i = hay.indexOf(needle, i + 1)) {
    if (!/[\p{L}\p{N}]/u.test(hay[i - 1]!)) return 2;
  }
  return hay.includes(needle) ? 1 : 0;
}

/**
 * The item's score for `query`, 0 when it does not match. The whole query
 * found in the name ranks first (a shorter name before a longer one), then a
 * query whose words are spread over the name and the rest.
 */
export function scoreItem(query: string, item: Pick<SearchItem, 'label' | 'where' | 'keywords' | 'floor'>): number {
  const q = normalizeSearchText(query).trim().replace(/\s+/g, ' ');
  if (!q) return 0;
  const whole = matchRank(q, item.label);
  if (whole > 0) return whole * 1000 - Math.min(item.label.length, 200);
  const rest = [item.where, ...(item.keywords ?? [])];
  let sum = 0;
  for (const term of q.split(' ')) {
    const inName = matchRank(term, item.label);
    if (inName > 0) { sum += inName * 10; continue; }
    const inRest = Math.max(0, ...rest.map((text) => matchRank(term, text)));
    if (inRest === 0) return item.floor ?? 0;
    sum += inRest;
  }
  return Math.min(sum, 900);
}

/** How many rows each group shows for a typed query. */
export const SECTION_LIMITS: Readonly<Record<keyof SearchSources, number>> = {
  actions: 6, pages: 6, agents: 6, work: 8, projects: 5, settings: 8,
};

/** Order of the groups when their best rows score the same. */
const TYPED_ORDER = ['pages', 'actions', 'agents', 'work', 'projects', 'settings'] as const;

function ranked(query: string, items: readonly SearchItem[], limit: number): { items: SearchItem[]; best: number } {
  const scored = items
    .map((item, index) => ({ item, index, score: scoreItem(query, item) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return { items: scored.slice(0, limit).map((entry) => entry.item), best: scored[0]?.score ?? 0 };
}

/**
 * The groups the box lists for `query`.
 *
 * - Empty: "Actions", then "Recent work" (the most recent first).
 * - `>` first: the actions only, filtered by what follows.
 * - Typed: one group per kind that has a match, the group holding the best
 *   match first, each cut to its limit.
 */
export function listSearch(query: string, sources: SearchSources): SearchSection[] {
  const trimmed = query.trim();
  if (trimmed.startsWith(ACTIONS_PREFIX)) {
    const rest = trimmed.slice(ACTIONS_PREFIX.length).trim();
    const items = rest ? ranked(rest, sources.actions, Number.POSITIVE_INFINITY).items : [...sources.actions];
    return items.length > 0 ? [{ id: 'actions', items }] : [];
  }
  if (!trimmed) {
    return [
      { id: 'actions', items: [...sources.actions] },
      { id: 'recent', items: sources.work.slice(0, RECENT_AT_REST) },
    ].filter((section) => section.items.length > 0);
  }
  const groups = TYPED_ORDER.map((id, order) => ({ id, order, ...ranked(trimmed, sources[id], SECTION_LIMITS[id]) }));
  return groups
    .filter((group) => group.items.length > 0)
    .sort((a, b) => b.best - a.best || a.order - b.order)
    .map(({ id, items }) => ({ id, items }));
}

/** The rows of every group, in the order the arrows walk them. */
export function flatten(sections: readonly SearchSection[]): SearchItem[] {
  return sections.flatMap((section) => section.items);
}

/**
 * The list of keys: one group per scope, in the order given; typed, only the
 * keys whose name, scope or caps match, best first in each group.
 */
export function listKeys(query: string, items: readonly (SearchItem & { scope: string })[], scopes: readonly string[]): SearchSection[] {
  const trimmed = query.trim();
  return scopes.flatMap((scope) => {
    const inScope = items.filter((item) => item.scope === scope);
    const shown = trimmed ? ranked(trimmed, inScope, Number.POSITIVE_INFINITY).items : inScope;
    return shown.length > 0 ? [{ id: scope, items: shown }] : [];
  });
}
