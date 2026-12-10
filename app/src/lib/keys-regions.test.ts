/**
 * F6 and Shift+F6 between the areas that carry `data-region` (sidebar, page,
 * panel), proved on a small page of its own: the frame that sets the
 * attribute is built on another branch.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { nextStopIndex, registerFocusStops } from './keys-regions';
import { installKeys } from './keys';

test('the next stop wraps, both ways, and starts at an end from nowhere', () => {
  assert.equal(nextStopIndex(3, 0, false), 1);
  assert.equal(nextStopIndex(3, 2, false), 0);
  assert.equal(nextStopIndex(3, 0, true), 2);
  assert.equal(nextStopIndex(3, -1, false), 0);
  assert.equal(nextStopIndex(3, -1, true), 2);
  assert.equal(nextStopIndex(0, -1, false), null);
});

async function page(ctx: TestContext, html: string) {
  const { JSDOM } = await import('jsdom');
  const window = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true }).window;
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'Element');
  Object.defineProperty(globalThis, 'Element', { value: window.Element, configurable: true, writable: true });
  ctx.after(installKeys({ platform: 'other', toggleSearch: () => {}, win: window as unknown as Window }));
  ctx.after(() => {
    window.close();
    if (saved) Object.defineProperty(globalThis, 'Element', saved); else Reflect.deleteProperty(globalThis, 'Element');
  });
  const doc = window.document;
  const f6 = (backwards = false) => {
    const target = doc.activeElement ?? doc.body;
    const event = new window.KeyboardEvent('keydown', { key: 'F6', code: 'F6', shiftKey: backwards, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const focused = () => {
    const active = doc.activeElement;
    return active?.id || active?.closest('[data-region]')?.getAttribute('data-region') || null;
  };
  return { window, doc, f6, focused };
}

// The page's area is written before the sidebar on purpose: the order is the
// areas' own (sidebar, page, panel), not the document's.
const FRAME = `
  <main data-region="page"><h1>Title</h1><input id="composer" /></main>
  <nav data-region="sidebar"><a id="row" href="/x">Row</a></nav>
  <aside data-region="panel"><button id="tab">Tab</button></aside>`;

test('F6 walks sidebar, page, panel and wraps; Shift+F6 walks back', async (t) => {
  const { f6, focused } = await page(t, FRAME);
  assert.ok(f6());
  assert.equal(focused(), 'sidebar');
  f6();
  assert.equal(focused(), 'page');
  f6();
  assert.equal(focused(), 'panel');
  f6();
  assert.equal(focused(), 'sidebar', 'wraps');
  f6(true);
  assert.equal(focused(), 'panel');
});

test('F6 leaves a field, and an area gives the focus back where it was', async (t) => {
  const { doc, f6, focused } = await page(t, FRAME);
  (doc.getElementById('composer') as HTMLInputElement).focus();
  assert.ok(f6(), 'F6 works from a field: it types nothing');
  assert.equal(focused(), 'panel');
  f6(true);
  assert.equal(focused(), 'composer', 'the page remembered its field');
});

test('a hidden area is skipped; with no area and no island, the key stays the browser\'s', async (t) => {
  const hidden = await page(t, `<nav data-region="sidebar" hidden><a href="/x">Row</a></nav><main data-region="page"></main>`);
  hidden.f6();
  assert.equal(hidden.focused(), 'page');
  hidden.f6();
  assert.equal(hidden.focused(), 'page', 'the only stop');
  const bare = await page(t, `<main><input /></main>`);
  assert.equal(bare.f6(), false);
});

test('islands inside the page are stops of their own, between sidebar and panel', async (t) => {
  const { doc, f6, focused } = await page(t, `
    <nav data-region="sidebar"><a href="/x">Row</a></nav>
    <main data-region="page"><h1 id="heading" tabindex="-1">Page</h1>
      <div id="islands"><section id="a" tabindex="-1"></section><section id="b" tabindex="-1"></section></div>
    </main>
    <aside data-region="panel"></aside>`);
  const stop = (id: string) => ({
    holds: (element: Element) => doc.getElementById(id)!.contains(element),
    focus: () => (doc.getElementById(id) as HTMLElement).focus(),
  });
  t.after(registerFocusStops({ root: () => doc.getElementById('islands'), stops: () => [stop('a'), stop('b')] }));
  const walk = () => { f6(); return focused(); };
  assert.deepEqual([walk(), walk(), walk(), walk(), walk()], ['sidebar', 'a', 'b', 'panel', 'sidebar']);
  // From the page's own heading, beside the islands: forward to the first island.
  (doc.getElementById('heading') as HTMLElement).focus();
  assert.equal(walk(), 'a');
  (doc.getElementById('heading') as HTMLElement).focus();
  f6(true);
  assert.equal(focused(), 'sidebar');
});

test('with no area on screen, the islands alone are walked, as before the frame', async (t) => {
  const { doc, f6, focused } = await page(t, `<div id="islands"><section id="a" tabindex="-1"></section><section id="b" tabindex="-1"></section></div>`);
  const stop = (id: string) => ({
    holds: (element: Element) => doc.getElementById(id)!.contains(element),
    focus: () => (doc.getElementById(id) as HTMLElement).focus(),
  });
  t.after(registerFocusStops({ root: () => doc.getElementById('islands'), stops: () => [stop('a'), stop('b')] }));
  f6();
  assert.equal(focused(), 'a');
  f6();
  assert.equal(focused(), 'b');
  f6();
  assert.equal(focused(), 'a', 'wraps');
});
