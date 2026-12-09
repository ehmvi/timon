/**
 * The Timon mark is inline SVG painted in the instance's colour: the theme's
 * primary for the product, so a theme recolours it; a fixed amber for the
 * development copy. The
 * wordmark is always in the markup, hidden, and revealed beside the T when the
 * link that holds the logo is hovered or focused. No raster file is served.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';

Object.defineProperty(globalThis, 'React', { value: React, configurable: true, writable: true });

test('the product mark is the official T in the theme\'s primary, 20 px tall by default', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BrandLogo } = await import('./brand-logo');
  const { TIMON_MARK } = await import('@/lib/brand-mark');
  const html = renderToStaticMarkup(React.createElement(BrandLogo, { className: 'h-8', alt: 'Timon' }));
  assert.match(html, /^<span[^>]*class="relative inline-flex shrink-0 h-8"/, 'the caller\'s height replaces the default');
  assert.match(html, /<svg viewBox="0 0 214.2 137"[^>]*data-brand-logo=""/);
  assert.ok(html.includes(`d="${TIMON_MARK.d}"`));
  assert.match(html.slice(0, html.indexOf('<svg')), /style="color:hsl\(var\(--primary\)\)"/, 'the product mark follows the theme');
  assert.ok(html.match(/fill="currentColor"/g)!.length === 6, 'the T and the five letters, all in the box\'s colour');
  assert.match(html, /role="img"[^>]*aria-label="Timon"|aria-label="Timon"[^>]*role="img"/);
  assert.ok(!html.includes('<img'), 'no raster file');
  const decorative = renderToStaticMarkup(React.createElement(BrandLogo, {}));
  assert.match(decorative, /^<span class="relative inline-flex h-5 shrink-0" style="color:hsl\(var\(--primary\)\)" aria-hidden="true"/, '20 px, and decorative next to a label');
});

test('the wordmark waits beside the T, at the proportions of the full logo, without taking any room', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BrandLogo } = await import('./brand-logo');
  const html = renderToStaticMarkup(React.createElement(BrandLogo, {}));
  const word = html.match(/<span class="([^"]*)" aria-hidden="true" data-brand-word="">(.*?)<\/span>/);
  assert.ok(word, 'the wordmark is in the markup');
  const [, classes = '', svg = ''] = word;
  // Gap 10.6 and drop 28.3 in the T's 137 units: the word is 94/137 of the T's height.
  assert.match(svg, /viewBox="-10.6 -28.3 568.9 137"/);
  assert.match(svg, /aspect-ratio:4\.15/);
  assert.equal(svg.match(/<path /g)!.length, 5);
  const list = classes.replaceAll('&amp;', '&').split(' ');
  for (const c of ['absolute', 'left-full', 'pointer-events-none', 'opacity-0', '[clip-path:inset(0_100%_0_0)]', '-translate-x-[6px]']) {
    assert.ok(list.includes(c), `hidden and laid over: ${c}`);
  }
  for (const c of ['[@media(hover:hover)]:[a:hover_&]:opacity-100', '[a:focus-visible_&]:opacity-100', '[a:focus-visible_&]:[clip-path:inset(0)]']) {
    assert.ok(list.includes(c), `revealed by the link: ${c}`);
  }
  assert.ok(list.includes('motion-reduce:[clip-path:none]') && list.includes('motion-reduce:transition-opacity'), 'a plain fade with reduced motion');
  assert.ok(!list.some((c) => /(^|:)w-|width/.test(c)), 'no width is animated');
});

test('the development copy paints its mark in a colour of its own', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BrandLogo } = await import('./brand-logo');
  const { InstanceProvider } = await import('./instance-provider');
  const { instanceIdentity } = await import('@/lib/instance');
  const html = renderToStaticMarkup(React.createElement(InstanceProvider, { value: instanceIdentity({ TIMON_INSTANCE: 'dev' }), children: null },
    React.createElement(BrandLogo, {})));
  assert.match(html, /^<span[^>]*style="color:#f59e0b"/);
  assert.ok(!html.includes('--primary'));
});

test('in the development copy only, a right-click switches to the product logo and hides the DEV pill', async (t) => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/agents', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'localStorage', 'StorageEvent', 'getComputedStyle', 'IS_REACT_ACT_ENVIRONMENT']) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const value = key === 'window' ? dom.window : key === 'IS_REACT_ACT_ENVIRONMENT' ? true : Reflect.get(dom.window, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  const { createRoot } = await import('react-dom/client');
  const { BrandLogo } = await import('./brand-logo');
  const { InstanceProvider, InstanceBadge } = await import('./instance-provider');
  const { instanceIdentity, RELEASE_INSTANCE } = await import('@/lib/instance');
  const root = createRoot(dom.window.document.getElementById('root')!);
  const act = (fn: () => void) => React.act(async () => { fn(); });
  t.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  const paint = (identity: typeof RELEASE_INSTANCE) => act(() => root.render(
    React.createElement(InstanceProvider, { value: identity, children: null },
      React.createElement(BrandLogo, {}), React.createElement(InstanceBadge, {}))));
  const svg = () => dom.window.document.querySelector<SVGElement>('svg[data-brand-logo]')!;
  /** The colour is set on the logo's box, which holds the T and the word. */
  const style = () => svg().parentElement!.getAttribute('style') ?? '';
  const rightClick = () => act(() => { svg().dispatchEvent(new dom.window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })); });
  const item = () => dom.window.document.querySelector<HTMLButtonElement>('[role="menu"] button');

  await paint(instanceIdentity({ TIMON_INSTANCE: 'dev' }));
  assert.match(style(), /rgb\(245, 158, 11\)/, 'the development amber');
  assert.match(dom.window.document.body.textContent ?? '', /DEV/);
  await rightClick();
  assert.ok(item(), 'the menu opens on the development mark');
  await act(() => { item()!.click(); });
  assert.match(style(), /--primary/, 'the product\'s colour');
  assert.ok(!/DEV/.test(dom.window.document.body.textContent ?? ''), 'the DEV pill is hidden for the screenshot');
  assert.equal(dom.window.localStorage.getItem('timon.dev.productLogo'), '1', 'kept for the next page');
  await rightClick();
  await act(() => { item()!.click(); });
  assert.match(style(), /rgb\(245, 158, 11\)/, 'and back');

  dom.window.localStorage.setItem('timon.dev.productLogo', '1');
  await paint(RELEASE_INSTANCE);
  await rightClick();
  assert.ok(!item(), 'the product has no such menu');
});

test('the top bar\'s logo link shows a bar under the T on keyboard focus, never a box around it', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('./topbar.tsx', import.meta.url), 'utf8');
  const link = /<Link\s+prefetch=\{false\}\s+href="\/"[^>]*className="([^"]*)"/.exec(source);
  assert.ok(link, 'the logo link is found');
  const list = link[1]!.split(' ');
  assert.ok(list.includes('focus-visible:outline-none'), 'no outline box cutting between the T and the word');
  for (const c of ['after:absolute', 'after:inset-x-0', 'after:-bottom-1', 'after:h-[2px]', 'after:rounded-full', 'after:bg-ring', 'after:opacity-0', 'focus-visible:after:opacity-100']) {
    assert.ok(list.includes(c), `a 2 px focus bar under the T: ${c}`);
  }
  assert.ok(!list.some((c) => c.startsWith('hover:') || c.includes(':hover')), 'hovering never shows the bar');
  assert.ok(!list.some((c) => /^(focus-visible:)?(ring|border|outline-(?!none))/.test(c)), 'no ring, border or outline of its own');
});
