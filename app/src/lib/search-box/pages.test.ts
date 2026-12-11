/**
 * The pages the search box lists come from the navigation's registry, with
 * their labels: the product's, a named arrangement, and a plugin's page whose
 * label only its own link states (read by `NavLabelProbe`, rendered here).
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';

async function mount(ctx: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent', 'MutationObserver', 'getComputedStyle', 'DocumentFragment', 'CustomEvent']) {
    install(key, key === 'window' ? dom.window : Reflect.get(dom.window, key));
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  ctx.after(() => {
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  return { dom, React, slots };
}

test('a plugin\'s page lands in the group of its path, System when unknown; an arrangement in Work', async () => {
  const { pageGroupOf, pagesOf } = await import('./pages');
  assert.equal(pageGroupOf('/kanban/reports'), 'work');
  assert.equal(pageGroupOf('/acme'), 'system');
  assert.equal(pageGroupOf('/islands/abc'), 'work');
  const pages = pagesOf([{ key: '/kanban' }, { key: '---' }, { key: '/acme' }, { key: '/acme' }, { key: undefined }], (href) => (href === '/kanban' ? 'Kanban' : null));
  assert.deepEqual(pages.map((p) => [p.href, p.label, p.group]), [['/kanban', 'Kanban', 'work'], ['/acme', '/acme', 'system']], 'separators out, one row per path, a path until its label is read');
});

test('a named arrangement is listed under the name a person gave it', async () => {
  const { knownNavLabel } = await import('./pages');
  const { arrangementHref } = await import('@/lib/island-arrangements');
  const arrangements = [{ id: 'focus', name: 'Deep focus', menu: true }] as unknown as Parameters<typeof knownNavLabel>[1]['arrangements'];
  assert.equal(knownNavLabel(arrangementHref('focus'), { arrangements }), 'Deep focus');
  assert.equal(knownNavLabel('/acme', { arrangements }), null, 'a plugin\'s label is only in what it paints');
});

test('the home page is listed as the menu names it in each mode', async () => {
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { registerNavItem } = await import('@/plugins-client/nav');
  const { knownNavLabel } = await import('./pages');
  const Icon = (() => null) as unknown as import('lucide-react').LucideIcon;
  const ctx = { id: 'ui-layout', caps: null, zoneVisible: () => true, register: () => {} };
  registerNavItem(ctx as unknown as Parameters<typeof registerNavItem>[0], { href: '/', labelKey: 'nav.cockpit', basicLabelKey: 'nav.home', icon: Icon, order: 10 });
  const none = { arrangements: [] };
  assert.equal(knownNavLabel('/', none, 'basic'), 'Home');
  assert.equal(knownNavLabel('/', none, 'expert'), 'Cockpit');
  assert.equal(knownNavLabel('/', none), 'Cockpit');
});

test('a plugin\'s page is listed with the label its own link paints', async (t) => {
  const { dom, React, slots } = await mount(t);
  const { createRoot } = await import('react-dom/client');
  const { NavLink } = await import('@/components/nav-link');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { useSearchPages } = await import('./pages');
  const { NavLabelProbe } = await import('@/components/search-box/nav-label-probe');
  slots.declareSlot('nav.item', 'list');
  const Icon = (() => null) as unknown as import('lucide-react').LucideIcon;
  // Through the kit's link, as the SDK offers it, and as a bare link of its own.
  slots.register({ slot: 'nav.item', pluginId: 'acme', key: '/acme', order: 300 }, function AcmeItem() {
    return React.createElement(NavLink, { href: '/acme', label: 'Acme reports', icon: Icon });
  });
  slots.register({ slot: 'nav.item', pluginId: 'growth', key: '/growth', order: 310 }, function Growth() {
    return React.createElement('a', { href: '/growth' }, 'Growth Studio');
  });

  let seen: { href: string; label: string; group: string }[] = [];
  function Reader() {
    seen = useSearchPages().map(({ href, label, group }) => ({ href, label, group }));
    return React.createElement(NavLabelProbe);
  }
  const router = { back() {}, forward() {}, refresh() {}, prefetch() {}, push() {}, replace() {} };
  const root = createRoot(dom.window.document.getElementById('root')!);
  await React.act(async () => {
    root.render(React.createElement(AppRouterContext.Provider, { value: router as never }, React.createElement(Reader)));
  });
  await React.act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  assert.deepEqual(seen, [
    { href: '/acme', label: 'Acme reports', group: 'system' },
    { href: '/growth', label: 'Growth Studio', group: 'system' },
  ]);
  const probe = dom.window.document.querySelector('[hidden]');
  assert.ok(probe?.hasAttribute('inert') && probe.getAttribute('aria-hidden') === 'true', 'the probe is out of sight and out of reach');
  await React.act(async () => { root.unmount(); });
});
