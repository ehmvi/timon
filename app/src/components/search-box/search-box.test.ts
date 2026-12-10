/**
 * The search box's window for a keyboard and a screen reader: a combobox that
 * drives a listbox, the current row its active descendant, arrows that walk
 * the rows, Enter that chooses, keys shown beside the row that has one, and
 * a box that says when nothing was found.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { SearchItem, SearchSection } from '@/lib/search-box/rank';

async function mount(ctx: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'MutationObserver', 'getComputedStyle', 'DocumentFragment', 'CustomEvent', 'requestAnimationFrame', 'cancelAnimationFrame']) {
    install(key, key === 'window' ? dom.window : Reflect.get(dom.window, key));
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { SearchBox } = await import('./search-box');
  const { Search } = await import('lucide-react');
  const root = createRoot(dom.window.document.getElementById('root')!);
  const act = (fn: () => void | Promise<void>) => React.act(async () => { await fn(); });
  ctx.after(async () => {
    await act(() => root.unmount());
    // The dialog's focus scope hands the focus back on a timer: let it run before the globals go.
    await act(() => new Promise((r) => setTimeout(r, 20)));
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  const chosen: string[] = [];
  const render = (sections: SearchSection[], query = '') => act(() => {
    root.render(React.createElement(SearchBox, {
      open: true,
      onOpenChange: () => {},
      query,
      onQueryChange: () => {},
      sections,
      sectionTitle: (id: string) => `Section ${id}`,
      iconOf: () => Search,
      onChoose: (item: SearchItem) => { chosen.push(item.id); },
      keysMode: false,
      onBack: () => {},
      platform: 'mac',
      keepFocusRef: { current: false },
    }));
  });
  const doc = dom.window.document;
  const field = () => doc.querySelector<HTMLInputElement>('[role="combobox"]')!;
  const press = (key: string) => act(() => {
    field().dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
  return { doc, render, field, press, chosen };
}

const row = (kind: SearchItem['kind'], label: string, extra: Partial<SearchItem> = {}): SearchItem => ({ id: `${kind}:${label}`, kind, label, where: 'Somewhere', ...extra });

test('a combobox drives a listbox; the current row is announced as its active descendant', async (t) => {
  const box = await mount(t);
  await box.render([
    { id: 'actions', items: [row('action', 'New task'), row('action', 'Hide or show the sidebar', { key: 'toggle-sidebar' })] },
    { id: 'recent', items: [row('work', 'Fix the login')] },
  ]);
  const field = box.field();
  const list = box.doc.getElementById(field.getAttribute('aria-controls')!)!;
  assert.equal(list.getAttribute('role'), 'listbox');
  assert.equal(field.getAttribute('aria-expanded'), 'true');
  assert.equal(box.doc.activeElement, field, 'the field has the focus on opening');
  const options = () => Array.from(list.querySelectorAll('[role="option"]'));
  assert.equal(options().length, 3);
  const current = () => box.doc.getElementById(field.getAttribute('aria-activedescendant')!)?.textContent;
  assert.match(current() ?? '', /New task/);
  await box.press('ArrowDown');
  assert.match(current() ?? '', /Hide or show the sidebar/);
  assert.equal(options()[1]!.getAttribute('aria-selected'), 'true');
  // The key is shown beside the row, as a Mac prints it, and said by the row's attribute.
  assert.match(options()[1]!.textContent ?? '', /⌘B$/);
  assert.equal(options()[1]!.getAttribute('aria-keyshortcuts'), 'Meta+B');
  await box.press('ArrowDown');
  await box.press('ArrowDown');
  assert.match(current() ?? '', /New task/, 'the arrows wrap');
  await box.press('ArrowUp');
  await box.press('Enter');
  assert.deepEqual(box.chosen, ['work:Fix the login']);
  // Each group is named for a screen reader.
  const group = list.querySelector('[role="group"]')!;
  assert.equal(box.doc.getElementById(group.getAttribute('aria-labelledby')!)?.textContent, 'Section actions');
  assert.equal(box.doc.querySelector('[role="status"]')?.textContent, '3 results');
});

test('nothing found says so, and what the search does not read', async (t) => {
  const box = await mount(t);
  await box.render([], 'zebra');
  assert.equal(box.field().getAttribute('aria-expanded'), 'false');
  const state = box.doc.querySelector('[data-list-state="empty"]');
  assert.match(state?.textContent ?? '', /Nothing found for “zebra”/);
  assert.match(state?.textContent ?? '', /not the text of conversations/);
  assert.equal(box.doc.querySelector('[role="status"]')?.textContent, 'No result');
});
