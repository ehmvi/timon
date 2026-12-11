/**
 * The keys of the whole app, and the one listener that answers them
 * (Worklist direction, C2).
 *
 * One table names every key the app answers. The keys that work on any page
 * (`GLOBAL_KEYS`) are answered here and nowhere else: the listener says what
 * was asked with a window event, and whoever owns the thing listens to the
 * event, never to `keydown`. The keys that belong to one element (the
 * composer's Enter, a menu's arrows) stay with that element; the table only
 * lists them (`LOCAL_KEYS`), so that the search box can show them all.
 *
 * `Mod` is Cmd on a Mac and Ctrl elsewhere. What a key reads as comes from
 * `keyLabel()`, so a tooltip, the search box and the documentation say the
 * same thing. Letting a person change a key is a feature still to decide
 * (`direction.md`, "Not decided yet").
 */
import { detectTerminalPlatform } from './terminal-keys';
import { focusRegion, trackRegionFocus } from './keys-regions';

export type KeyPlatform = 'mac' | 'other';

/** One chord: the modifiers it needs, and the key as the keyboard prints it. */
export type Chord = { mod?: boolean; alt?: boolean; shift?: boolean; key: string };

/** The keys answered by the listener of this file. */
export const GLOBAL_KEY_IDS = [
  'open-search',
  'toggle-sidebar',
  'open-work-item',
  'focus-next-region',
  'focus-previous-region',
  'toggle-agents-bar',
] as const;
export type GlobalKeyId = (typeof GLOBAL_KEY_IDS)[number];

/** Keys that belong to an element; listed, not answered here. */
export const LOCAL_KEY_IDS = [
  'close',
  'composer-send',
  'composer-newline',
  'composer-send-other-way',
  'composer-history',
  'islands-move-tab',
  'islands-move-island',
  'agents-search',
  'workflows-undo',
  'workflows-redo',
  'files-save',
  'idea-create',
] as const;
export type LocalKeyId = (typeof LOCAL_KEY_IDS)[number];

export type KeyId = GlobalKeyId | LocalKeyId;

/** Where a key works: the title of its group in the list of keys (`searchBox.scope.<scope>`). */
export type KeyScope = 'everywhere' | 'composer' | 'islands' | 'multichat' | 'workflows' | 'files' | 'ideas';

export type KeySpec<Id extends KeyId = KeyId> = {
  id: Id;
  /** Alternatives, any of which does it. `open-work-item` stands for Mod+1 to Mod+9. */
  chords: readonly Chord[];
  scope: KeyScope;
  /** Message key of what it does. */
  labelKey: string;
  /** Answered while the focus is in a field: only the keys meant to (the search box's). */
  whileTyping?: boolean;
};

export const GLOBAL_KEYS: { readonly [Id in GlobalKeyId]: KeySpec<Id> } = {
  'open-search': { id: 'open-search', chords: [{ mod: true, key: 'K' }], scope: 'everywhere', labelKey: 'searchBox.key.openSearch', whileTyping: true },
  // `VerticalNav` listens to `timon:toggle-sidebar`, beside its own pin button.
  'toggle-sidebar': { id: 'toggle-sidebar', chords: [{ mod: true, key: 'B' }], scope: 'everywhere', labelKey: 'searchBox.key.toggleSidebar' },
  // A page with a work list listens to `timon:open-work-item`; where none does,
  // Mod+1…9 stays with the browser.
  'open-work-item': { id: 'open-work-item', chords: [{ mod: true, key: '1' }], scope: 'everywhere', labelKey: 'searchBox.key.openWorkItem' },
  // F6 types nothing: it moves the focus out of a field too, as it did between islands.
  'focus-next-region': { id: 'focus-next-region', chords: [{ key: 'F6' }], scope: 'everywhere', labelKey: 'searchBox.key.focusNextRegion', whileTyping: true },
  'focus-previous-region': { id: 'focus-previous-region', chords: [{ shift: true, key: 'F6' }], scope: 'everywhere', labelKey: 'searchBox.key.focusPreviousRegion', whileTyping: true },
  // Multichat's agents bar held Mod+B until the sidebar took it (`agent-side-rail.tsx`
  // listens to `timon:toggle-agents-bar`). Mod+Alt+B is the second side bar of a code
  // editor; Mod+Shift+B is the browser's bookmarks bar.
  'toggle-agents-bar': { id: 'toggle-agents-bar', chords: [{ mod: true, alt: true, key: 'B' }], scope: 'multichat', labelKey: 'searchBox.key.toggleAgentsBar' },
};

export const LOCAL_KEYS: { readonly [Id in LocalKeyId]: KeySpec<Id> } = {
  // Every dialog, sheet and menu of the kit (Radix), the search box included.
  close: { id: 'close', chords: [{ key: 'Escape' }], scope: 'everywhere', labelKey: 'searchBox.key.close' },
  // components/chat/composer.tsx
  'composer-send': { id: 'composer-send', chords: [{ key: 'Enter' }], scope: 'composer', labelKey: 'searchBox.key.composerSend' },
  'composer-newline': { id: 'composer-newline', chords: [{ shift: true, key: 'Enter' }], scope: 'composer', labelKey: 'searchBox.key.composerNewline' },
  'composer-send-other-way': { id: 'composer-send-other-way', chords: [{ mod: true, key: 'Enter' }], scope: 'composer', labelKey: 'searchBox.key.composerSendOtherWay' },
  'composer-history': { id: 'composer-history', chords: [{ key: 'ArrowUp' }, { key: 'ArrowDown' }], scope: 'composer', labelKey: 'searchBox.key.composerHistory' },
  // lib/island-keyboard.ts, on a focused tab of an island
  'islands-move-tab': { id: 'islands-move-tab', chords: [{ key: 'M' }], scope: 'islands', labelKey: 'searchBox.key.islandsMoveTab' },
  'islands-move-island': { id: 'islands-move-island', chords: [{ shift: true, key: 'M' }], scope: 'islands', labelKey: 'searchBox.key.islandsMoveIsland' },
  // app/multichat/agent-side-rail.tsx
  'agents-search': { id: 'agents-search', chords: [{ key: '/' }], scope: 'multichat', labelKey: 'searchBox.key.agentsSearch' },
  // plugins-client/workflows/builder.tsx
  'workflows-undo': { id: 'workflows-undo', chords: [{ mod: true, key: 'Z' }], scope: 'workflows', labelKey: 'searchBox.key.workflowsUndo' },
  'workflows-redo': { id: 'workflows-redo', chords: [{ mod: true, shift: true, key: 'Z' }, { mod: true, key: 'Y' }], scope: 'workflows', labelKey: 'searchBox.key.workflowsRedo' },
  // components/chat/file-island.tsx
  'files-save': { id: 'files-save', chords: [{ mod: true, key: 'S' }], scope: 'files', labelKey: 'searchBox.key.filesSave' },
  // plugins-client/kanban/project-todo-create-dialog.tsx
  'idea-create': { id: 'idea-create', chords: [{ mod: true, key: 'Enter' }], scope: 'ideas', labelKey: 'searchBox.key.ideaCreate' },
};

export const KEY_SCOPES: readonly KeyScope[] = ['everywhere', 'composer', 'islands', 'multichat', 'workflows', 'files', 'ideas'];

export function keySpec(id: KeyId): KeySpec {
  return (GLOBAL_KEYS as Record<string, KeySpec>)[id] ?? (LOCAL_KEYS as Record<string, KeySpec>)[id]!;
}

/** Every key, global first, in the order of the table. */
export function allKeys(): KeySpec[] {
  return [...Object.values(GLOBAL_KEYS) as KeySpec[], ...Object.values(LOCAL_KEYS) as KeySpec[]];
}

// ── Events ───────────────────────────────────────────────────────────────

/** Opens the search box: the frame's "Search" button sends it, on a phone too. */
export const OPEN_SEARCH_EVENT = 'timon:open-search';
/** Mod+B: the frame's sidebar hides or shows itself, and cancels the event to say it did. */
export const TOGGLE_SIDEBAR_EVENT = 'timon:toggle-sidebar';
/** Mod+1 … Mod+9: `detail.index` from 0, the work list opens that row and cancels the event. */
export const OPEN_WORK_ITEM_EVENT = 'timon:open-work-item';
/** Mod+Alt+B: Multichat folds or unfolds its agents bar, and cancels the event to say it did. */
export const TOGGLE_AGENTS_BAR_EVENT = 'timon:toggle-agents-bar';

export type OpenWorkItemDetail = { index: number };

/** Opens the search box from anywhere: a button, a menu, a plugin. */
export function openSearch(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
}

// ── Labels ───────────────────────────────────────────────────────────────

export function currentKeyPlatform(): KeyPlatform {
  return detectTerminalPlatform() === 'mac' ? 'mac' : 'other';
}

const MAC_NAMES: Readonly<Record<string, string>> = { Enter: '↩', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const OTHER_NAMES: Readonly<Record<string, string>> = { Enter: 'Enter', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };

/**
 * The caps of one chord, in the order the platform writes them: ⌥⇧⌘ before
 * the key on a Mac (Apple's order), Ctrl, Alt, Shift elsewhere.
 */
export function chordCaps(chord: Chord, platform: KeyPlatform): string[] {
  const names = platform === 'mac' ? MAC_NAMES : OTHER_NAMES;
  const key = names[chord.key] ?? chord.key;
  if (platform === 'mac') {
    return [...(chord.alt ? ['⌥'] : []), ...(chord.shift ? ['⇧'] : []), ...(chord.mod ? ['⌘'] : []), key];
  }
  return [...(chord.mod ? ['Ctrl'] : []), ...(chord.alt ? ['Alt'] : []), ...(chord.shift ? ['Shift'] : []), key];
}

/** One chord as text: "⌥⌘B" on a Mac, "Ctrl+Alt+B" elsewhere. */
export function chordLabel(chord: Chord, platform: KeyPlatform): string {
  return chordCaps(chord, platform).join(platform === 'mac' ? '' : '+');
}

/**
 * What a key reads as, for a tooltip or a label: `keyLabel('toggle-sidebar')`
 * is "⌘B" on a Mac and "Ctrl+B" elsewhere. Mod+1 … Mod+9 read as a range
 * ("Ctrl+1…9"); one row's key is `workItemKeyLabel(index)`. Alternatives are
 * joined with " / ".
 */
export function keyLabel(id: KeyId, platform: KeyPlatform = currentKeyPlatform()): string {
  if (id === 'open-work-item') return `${chordLabel({ mod: true, key: '1' }, platform)}…9`;
  return keySpec(id).chords.map((chord) => chordLabel(chord, platform)).join(' / ');
}

/** The key of the work list's row `index` (from 0), or `null` past the ninth. */
export function workItemKeyLabel(index: number, platform: KeyPlatform = currentKeyPlatform()): string | null {
  if (!Number.isInteger(index) || index < 0 || index > 8) return null;
  return chordLabel({ mod: true, key: String(index + 1) }, platform);
}

/** The value of `aria-keyshortcuts` for a control that does what the key does. */
export function ariaKeyShortcuts(id: KeyId, platform: KeyPlatform = currentKeyPlatform()): string {
  const chords = id === 'open-work-item'
    ? Array.from({ length: 9 }, (_, i): Chord => ({ mod: true, key: String(i + 1) }))
    : keySpec(id).chords;
  return chords.map((chord) => [
    ...(chord.mod ? [platform === 'mac' ? 'Meta' : 'Control'] : []),
    ...(chord.alt ? ['Alt'] : []),
    ...(chord.shift ? ['Shift'] : []),
    chord.key,
  ].join('+')).join(' ');
}

// ── Matching ─────────────────────────────────────────────────────────────

export type KeyEventLike = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

/**
 * The key a chord names, read the way the person's keyboard prints it: the
 * letter of `key` on a Latin layout, the physical key elsewhere (a Cyrillic
 * layout, Option on a Mac which turns B into ∫, a digit row that needs Shift
 * on AZERTY).
 */
function keyOf(event: KeyEventLike): string {
  if (/^[a-z]$/i.test(event.key)) return event.key.toUpperCase();
  if (/^[0-9]$/.test(event.key)) return event.key;
  const letter = /^Key([A-Z])$/.exec(event.code ?? '');
  if (letter) return letter[1]!;
  const digit = /^Digit([0-9])$/.exec(event.code ?? '');
  if (digit) return digit[1]!;
  return event.key;
}

/** Exactly this chord: the modifiers it names and no other. */
export function matchesChord(event: KeyEventLike, chord: Chord, platform: KeyPlatform): boolean {
  const mod = platform === 'mac' ? event.metaKey : event.ctrlKey;
  const other = platform === 'mac' ? event.ctrlKey : event.metaKey;
  if (other || mod !== !!chord.mod || event.altKey !== !!chord.alt || event.shiftKey !== !!chord.shift) return false;
  return keyOf(event) === chord.key;
}

export type KeyMatch = { id: GlobalKeyId; index?: number };

/** Which global key the event is, if any. Mod+1 … Mod+9 carry the row's index from 0. */
export function matchGlobalKey(event: KeyEventLike, platform: KeyPlatform): KeyMatch | null {
  for (const spec of Object.values(GLOBAL_KEYS) as KeySpec<GlobalKeyId>[]) {
    if (spec.id === 'open-work-item') {
      const digit = keyOf(event);
      if (/^[1-9]$/.test(digit) && matchesChord(event, { mod: true, key: digit }, platform)) {
        return { id: 'open-work-item', index: Number(digit) - 1 };
      }
      continue;
    }
    if (spec.chords.some((chord) => matchesChord(event, chord, platform))) return { id: spec.id };
  }
  return null;
}

const NOT_TYPED_INPUTS = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit']);

/**
 * Whether the focus is somewhere a person types: a text field, a select, an
 * editable text, the terminal. Keys other than the search box's and F6 stay
 * out of there: Mod+B makes bold in an editor, Mod+1 belongs to the field.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const element = target as Element;
  if (element.closest('[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], .xterm, [role="textbox"]')) return true;
  const tag = element.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NOT_TYPED_INPUTS.has(((element as HTMLInputElement).type || 'text').toLowerCase());
  return false;
}

/** A modal dialog is open: the page under it does not take the page's keys. */
function modalOpen(doc: Document): boolean {
  return doc.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]') !== null;
}

// ── The listener ─────────────────────────────────────────────────────────

export type KeysOptions = {
  platform: KeyPlatform;
  /** Mod+K: opens the box, or closes it when it is open. */
  toggleSearch: () => void;
  win?: Window;
};

/**
 * Installs the one listener of the app's keys, on the window in the bubbling
 * phase: whatever handled a key before (a terminal's program, an editor, a
 * menu) called `preventDefault` and keeps it.
 */
export function installKeys({ platform, toggleSearch, win = window }: KeysOptions): () => void {
  const doc = win.document;
  // The window's own constructor: a test's window is not the global one.
  const Custom = (win as Window & typeof globalThis).CustomEvent ?? CustomEvent;
  // Whether a listener answered the first press of a key: a held key's
  // repeats are taken from the browser exactly when the first press was.
  const answeredAt = new Map<string, boolean>();
  // A key is taken from the browser only where a listener answered (cancelled
  // the event): elsewhere Mod+B and Mod+1…9 stay the browser's.
  const ask = (id: string, repeat: boolean, make: () => Event): boolean => {
    if (repeat) return answeredAt.get(id) ?? false;
    const answered = !win.dispatchEvent(make());
    answeredAt.set(id, answered);
    return answered;
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const match = matchGlobalKey(event, platform);
    if (!match) return;
    const spec = GLOBAL_KEYS[match.id];
    if (!spec.whileTyping && isTypingTarget(event.target)) return;
    // The search box opens over a dialog too; the page's own keys wait until it closes.
    if (match.id !== 'open-search' && modalOpen(doc)) return;
    switch (match.id) {
      case 'open-search':
        event.preventDefault();
        if (!event.repeat) toggleSearch();
        return;
      case 'toggle-sidebar':
        if (ask(match.id, event.repeat, () => new Custom(TOGGLE_SIDEBAR_EVENT, { cancelable: true }))) event.preventDefault();
        return;
      case 'open-work-item': {
        const index = match.index ?? 0;
        if (ask(`${match.id}:${index}`, event.repeat, () => new Custom<OpenWorkItemDetail>(OPEN_WORK_ITEM_EVENT, { cancelable: true, detail: { index } }))) event.preventDefault();
        return;
      }
      case 'toggle-agents-bar':
        if (ask(match.id, event.repeat, () => new Custom(TOGGLE_AGENTS_BAR_EVENT, { cancelable: true }))) event.preventDefault();
        return;
      case 'focus-next-region':
      case 'focus-previous-region':
        if (focusRegion(doc, match.id === 'focus-previous-region')) event.preventDefault();
        return;
    }
  };
  win.addEventListener('keydown', onKeyDown);
  const untrack = trackRegionFocus(doc);
  return () => {
    win.removeEventListener('keydown', onKeyDown);
    untrack();
  };
}
