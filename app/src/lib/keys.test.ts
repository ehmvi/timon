/**
 * The app's keys (Worklist direction, C2): one table, one listener, the
 * words of each key right for a Mac and for the others, and no key but the
 * search box's (and F6) taken from someone typing.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import {
  GLOBAL_KEYS,
  LOCAL_KEYS,
  OPEN_WORK_ITEM_EVENT,
  TOGGLE_AGENTS_BAR_EVENT,
  TOGGLE_SIDEBAR_EVENT,
  allKeys,
  ariaKeyShortcuts,
  installKeys,
  isTypingTarget,
  keyLabel,
  matchGlobalKey,
  workItemKeyLabel,
  type KeyEventLike,
} from './keys';

const press = (init: Partial<KeyEventLike>): KeyEventLike => ({
  key: '', code: '', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...init,
});

test('a key reads right for a Mac and for the others', () => {
  assert.equal(keyLabel('open-search', 'mac'), '⌘K');
  assert.equal(keyLabel('open-search', 'other'), 'Ctrl+K');
  assert.equal(keyLabel('toggle-sidebar', 'mac'), '⌘B');
  assert.equal(keyLabel('toggle-sidebar', 'other'), 'Ctrl+B');
  assert.equal(keyLabel('toggle-agents-bar', 'mac'), '⌥⌘B');
  assert.equal(keyLabel('toggle-agents-bar', 'other'), 'Ctrl+Alt+B');
  assert.equal(keyLabel('focus-previous-region', 'other'), 'Shift+F6');
  assert.equal(keyLabel('focus-previous-region', 'mac'), '⇧F6');
  assert.equal(keyLabel('open-work-item', 'other'), 'Ctrl+1…9');
  assert.equal(keyLabel('workflows-redo', 'other'), 'Ctrl+Shift+Z / Ctrl+Y');
  assert.equal(workItemKeyLabel(2, 'mac'), '⌘3');
  assert.equal(workItemKeyLabel(9, 'mac'), null, 'a tenth row has no key');
  assert.equal(ariaKeyShortcuts('toggle-sidebar', 'mac'), 'Meta+B');
  assert.equal(ariaKeyShortcuts('toggle-agents-bar', 'other'), 'Control+Alt+B');
});

test('every key of the table has its words in English', async () => {
  const { setLocale, t } = await import('./i18n');
  setLocale('en');
  for (const spec of allKeys()) assert.notEqual(t(spec.labelKey), spec.labelKey, spec.id);
  // No two global keys share a chord: each key has one owner.
  const seen = new Set<string>();
  for (const spec of Object.values(GLOBAL_KEYS)) {
    for (const chord of spec.chords) {
      const id = JSON.stringify(chord);
      assert.ok(!seen.has(id), `${spec.id} reuses a chord`);
      seen.add(id);
    }
  }
  assert.ok(Object.keys(LOCAL_KEYS).length > 0);
});

test('Mod is Cmd on a Mac and Ctrl elsewhere, never both', () => {
  assert.deepEqual(matchGlobalKey(press({ key: 'k', metaKey: true }), 'mac'), { id: 'open-search' });
  assert.equal(matchGlobalKey(press({ key: 'k', ctrlKey: true }), 'mac'), null, 'Ctrl+K stays the terminal\'s on a Mac');
  assert.deepEqual(matchGlobalKey(press({ key: 'k', ctrlKey: true }), 'other'), { id: 'open-search' });
  assert.equal(matchGlobalKey(press({ key: 'k', ctrlKey: true, metaKey: true }), 'other'), null);
  assert.equal(matchGlobalKey(press({ key: 'K', ctrlKey: true, shiftKey: true }), 'other'), null, 'Shift is not ignored');
});

test('the physical key counts where the layout prints another letter', () => {
  // Option turns B into ∫ on a Mac; a Cyrillic layout prints и; AZERTY needs Shift for 1.
  assert.deepEqual(matchGlobalKey(press({ key: '∫', code: 'KeyB', metaKey: true, altKey: true }), 'mac'), { id: 'toggle-agents-bar' });
  assert.deepEqual(matchGlobalKey(press({ key: 'и', code: 'KeyB', ctrlKey: true }), 'other'), { id: 'toggle-sidebar' });
  assert.deepEqual(matchGlobalKey(press({ key: '&', code: 'Digit1', ctrlKey: true }), 'other'), { id: 'open-work-item', index: 0 });
  assert.deepEqual(matchGlobalKey(press({ key: '9', code: 'Digit9', metaKey: true }), 'mac'), { id: 'open-work-item', index: 8 });
  assert.equal(matchGlobalKey(press({ key: '0', code: 'Digit0', metaKey: true }), 'mac'), null, 'Mod+0 is the browser\'s zoom');
  assert.deepEqual(matchGlobalKey(press({ key: 'F6', code: 'F6' }), 'other'), { id: 'focus-next-region' });
  assert.deepEqual(matchGlobalKey(press({ key: 'F6', code: 'F6', shiftKey: true }), 'other'), { id: 'focus-previous-region' });
  assert.equal(matchGlobalKey(press({ key: 'F6', code: 'F6', ctrlKey: true }), 'other'), null, 'Ctrl+F6 is not ours');
});

async function dom(ctx: TestContext) {
  const { JSDOM } = await import('jsdom');
  const window = new JSDOM(`<div id="root">
    <input id="field" />
    <input id="box" type="checkbox" />
    <textarea id="area"></textarea>
    <div id="editor" contenteditable="true"><p id="para">x</p></div>
    <div class="xterm"><textarea id="term"></textarea></div>
    <button id="button">b</button>
  </div>`, { url: 'http://localhost/', pretendToBeVisual: true }).window;
  ctx.after(() => window.close());
  return window;
}

test('a field, an editor and the terminal are where a person types', async (t) => {
  const window = await dom(t);
  const at = (id: string) => window.document.getElementById(id);
  assert.ok(isTypingTarget(at('field')));
  assert.ok(isTypingTarget(at('area')));
  assert.ok(isTypingTarget(at('para')), 'inside an editable text');
  assert.ok(isTypingTarget(at('term')));
  assert.ok(!isTypingTarget(at('box')), 'a checkbox types nothing');
  assert.ok(!isTypingTarget(at('button')));
  assert.ok(!isTypingTarget(null));
});

test('the listener says what was asked with window events, and leaves a field alone', async (t) => {
  const window = await dom(t);
  const heard: string[] = [];
  for (const name of [TOGGLE_SIDEBAR_EVENT, OPEN_WORK_ITEM_EVENT, TOGGLE_AGENTS_BAR_EVENT]) {
    window.addEventListener(name, (event) => {
      const detail = (event as CustomEvent<{ index?: number }>).detail;
      heard.push(detail?.index === undefined ? name : `${name}:${detail.index}`);
    });
  }
  let searches = 0;
  t.after(installKeys({ platform: 'other', toggleSearch: () => { searches += 1; }, win: window as unknown as Window }));
  const fire = (id: string, init: KeyboardEventInit) => {
    const event = new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    window.document.getElementById(id)!.dispatchEvent(event);
    return event.defaultPrevented;
  };

  // Nobody answered: the events go out, the keys stay the browser's.
  assert.ok(!fire('button', { key: 'b', code: 'KeyB', ctrlKey: true }));
  assert.ok(!fire('button', { key: '3', code: 'Digit3', ctrlKey: true }));
  assert.deepEqual(heard, [TOGGLE_SIDEBAR_EVENT, `${OPEN_WORK_ITEM_EVENT}:2`]);

  // In a field, Mod+B and Mod+1 belong to the field; Mod+K still opens the box.
  heard.length = 0;
  assert.ok(!fire('field', { key: 'b', code: 'KeyB', ctrlKey: true }));
  assert.ok(!fire('para', { key: '1', code: 'Digit1', ctrlKey: true }));
  assert.deepEqual(heard, []);
  assert.ok(fire('field', { key: 'k', code: 'KeyK', ctrlKey: true }));
  assert.equal(searches, 1);
  // Held down, it opens once.
  fire('field', { key: 'k', code: 'KeyK', ctrlKey: true, repeat: true });
  assert.equal(searches, 1);

  // A key a handler already took is not taken twice (a terminal's program).
  const taken = new window.KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true, cancelable: true });
  taken.preventDefault();
  window.document.getElementById('term')!.dispatchEvent(taken);
  assert.equal(searches, 1);

  // The agents bar's key is taken from the browser only where a bar answered.
  assert.ok(!fire('button', { key: 'b', code: 'KeyB', ctrlKey: true, altKey: true }));
  const answer = (event: Event) => event.preventDefault();
  window.addEventListener(TOGGLE_AGENTS_BAR_EVENT, answer);
  assert.ok(fire('button', { key: 'b', code: 'KeyB', ctrlKey: true, altKey: true }));
  window.removeEventListener(TOGGLE_AGENTS_BAR_EVENT, answer);
});

test('Mod+B and Mod+1…9 are taken from the browser only where a listener answered', async (t) => {
  const window = await dom(t);
  t.after(installKeys({ platform: 'other', toggleSearch: () => {}, win: window as unknown as Window }));
  const fire = (init: KeyboardEventInit) => {
    const event = new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    window.document.getElementById('button')!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  // No work list on the page: Mod+1 stays the browser's tab switch.
  assert.ok(!fire({ key: '1', code: 'Digit1', ctrlKey: true }));
  assert.ok(!fire({ key: 'b', code: 'KeyB', ctrlKey: true }));

  const answer = (event: Event) => {
    assert.ok(event.cancelable);
    event.preventDefault();
  };
  window.addEventListener(OPEN_WORK_ITEM_EVENT, answer);
  window.addEventListener(TOGGLE_SIDEBAR_EVENT, answer);
  assert.ok(fire({ key: '1', code: 'Digit1', ctrlKey: true }));
  assert.ok(fire({ key: 'b', code: 'KeyB', ctrlKey: true }));
  // Held down, the repeats follow the first press without asking again.
  assert.ok(fire({ key: 'b', code: 'KeyB', ctrlKey: true, repeat: true }));
  window.removeEventListener(OPEN_WORK_ITEM_EVENT, answer);
  window.removeEventListener(TOGGLE_SIDEBAR_EVENT, answer);
  assert.ok(!fire({ key: '1', code: 'Digit1', ctrlKey: true }));
});

test('under an open dialog, the page\'s keys wait; the search box opens over it', async (t) => {
  const window = await dom(t);
  const dialog = window.document.createElement('div');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('data-state', 'open');
  window.document.body.append(dialog);
  let toggled = 0;
  window.addEventListener(TOGGLE_SIDEBAR_EVENT, () => { toggled += 1; });
  let searches = 0;
  t.after(installKeys({ platform: 'mac', toggleSearch: () => { searches += 1; }, win: window as unknown as Window }));
  window.document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'b', code: 'KeyB', metaKey: true, bubbles: true, cancelable: true }));
  window.document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', code: 'KeyK', metaKey: true, bubbles: true, cancelable: true }));
  assert.equal(toggled, 0);
  assert.equal(searches, 1);
});
