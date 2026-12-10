/**
 * F6 and Shift+F6: the focus moves from area to area (Worklist direction,
 * C2), the panes key of desktop applications.
 *
 * The areas are the elements that carry `data-region`, in a fixed order
 * (`REGION_ORDER`): the frame sets it on the sidebar and the page, the right
 * panel on itself. A group of stops inside an area (the islands of a page,
 * each one stop, as F6 walked them before the frame had areas) registers
 * itself with `registerFocusStops`, and its stops take the area's place. With
 * no area on screen, the groups alone are walked, as before.
 *
 * Read by the one listener of `lib/keys.ts`; nothing else answers F6.
 */

export const REGION_ATTRIBUTE = 'data-region';
export const REGION_ORDER = ['sidebar', 'page', 'panel'] as const;
export type RegionName = (typeof REGION_ORDER)[number];

/** One place F6 can land on. */
export type FocusStop = {
  /** The focus is inside this stop. */
  holds: (element: Element) => boolean;
  focus: () => void;
};

/** Stops that live inside one area, in their own order. */
export type FocusStopGroup = {
  /** Where the group is: it takes the place of the area that contains this element. */
  root: () => Element | null;
  stops: () => readonly FocusStop[];
};

const groups = new Set<FocusStopGroup>();

/** Adds a group of stops to the walk; the returned function takes it out. */
export function registerFocusStops(group: FocusStopGroup): () => void {
  groups.add(group);
  return () => { groups.delete(group); };
}

/**
 * The next stop, from `current` (-1: the focus is in no stop), wrapping.
 * Pure, for the tests: `count` stops, one step forward or back.
 */
export function nextStopIndex(count: number, current: number, backwards: boolean): number | null {
  if (count <= 0) return null;
  if (current < 0) return backwards ? count - 1 : 0;
  return (current + (backwards ? -1 : 1) + count) % count;
}

// The element that last held the focus in each area: F6 goes back to it.
const lastFocused = new WeakMap<Element, Element>();

function regionsOf(doc: Document): Element[] {
  const found = Array.from(doc.querySelectorAll(`[${REGION_ATTRIBUTE}]`));
  const rank = (element: Element) => {
    const at = (REGION_ORDER as readonly string[]).indexOf(element.getAttribute(REGION_ATTRIBUTE) ?? '');
    return at < 0 ? REGION_ORDER.length : at;
  };
  // Hidden areas (a folded sidebar, a closed panel) are not stops.
  return found
    .filter((element) => !element.closest('[hidden], [inert], [aria-hidden="true"]'))
    .map((element, order) => ({ element, order, rank: rank(element) }))
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map((entry) => entry.element);
}

function focusElement(element: Element): void {
  const target = element as HTMLElement;
  if (typeof target.focus !== 'function') return;
  // An area is reached by F6, not by Tab: focusable from script only.
  if (!target.hasAttribute('tabindex') && target.tabIndex < 0) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function regionStop(region: Element): FocusStop {
  return {
    holds: (element) => region.contains(element),
    focus: () => {
      const remembered = lastFocused.get(region);
      if (remembered && remembered.isConnected && region.contains(remembered)) focusElement(remembered);
      else focusElement(region);
    },
  };
}

type PlacedStop = FocusStop & { region: Element | null };

function documentOrder(a: Element, b: Element): number {
  if (a === b) return 0;
  // DOCUMENT_POSITION_FOLLOWING = 4: `b` comes after `a`.
  return a.compareDocumentPosition(b) & 4 ? -1 : 1;
}

/** Every stop on screen, in walking order. */
export function collectStops(doc: Document): PlacedStop[] {
  const live = [...groups]
    .map((group) => ({ root: group.root(), group }))
    .filter((entry): entry is { root: Element; group: FocusStopGroup } => entry.root !== null && entry.root.isConnected)
    .sort((a, b) => documentOrder(a.root, b.root));
  const regions = regionsOf(doc);
  const placed: PlacedStop[] = [];
  const used = new Set<FocusStopGroup>();
  for (const region of regions) {
    const inside = live.filter((entry) => region.contains(entry.root));
    const stops = inside.flatMap((entry) => entry.group.stops());
    inside.forEach((entry) => used.add(entry.group));
    if (stops.length > 0) placed.push(...stops.map((stop) => ({ ...stop, region })));
    else placed.push({ ...regionStop(region), region });
  }
  // Groups in no area: after the areas, or alone when there is none.
  for (const entry of live) {
    if (used.has(entry.group)) continue;
    placed.push(...entry.group.stops().map((stop) => ({ ...stop, region: null })));
  }
  return placed;
}

/**
 * Moves the focus to the next stop (the previous one with `backwards`).
 * `false` when there is nowhere to go: the key is then left to the browser.
 */
export function focusRegion(doc: Document, backwards: boolean): boolean {
  const stops = collectStops(doc);
  if (stops.length === 0) return false;
  const active = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
  const current = active ? stops.findIndex((stop) => stop.holds(active)) : -1;
  if (current < 0 && active) {
    // In an area but outside its stops (a page's own header beside its
    // islands): forward lands on the area's first stop, back on the stop before it.
    const first = stops.findIndex((stop) => stop.region !== null && stop.region.contains(active));
    if (first >= 0) {
      stops[backwards ? (first - 1 + stops.length) % stops.length : first]!.focus();
      return true;
    }
  }
  const next = nextStopIndex(stops.length, current, backwards);
  if (next === null) return false;
  stops[next]!.focus();
  return true;
}

/** Remembers, per area, where the focus last was. Installed by `installKeys`. */
export function trackRegionFocus(doc: Document): () => void {
  const onFocusIn = (event: FocusEvent): void => {
    const target = event.target;
    if (!(target instanceof doc.defaultView!.Element)) return;
    const region = target.closest(`[${REGION_ATTRIBUTE}]`);
    if (region && region !== target) lastFocused.set(region, target);
  };
  doc.addEventListener('focusin', onFocusIn, true);
  return () => doc.removeEventListener('focusin', onFocusIn, true);
}
