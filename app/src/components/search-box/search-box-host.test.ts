/**
 * The search box in the app (Worklist direction, C1): opened by Ctrl+K from
 * the page and by `timon:open-search` from a button, it finds a single
 * setting by the Settings search's hidden keyword, an agent and a piece of
 * work from the routes the pages read, and Escape gives the focus back.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';

type Json = Record<string, unknown>;

const SETTING = {
  key: 'TIMON_MAX_LIVE_MISSIONS', type: 'int', group: 'Missions', label: 'Live missions (soft cap)', description: 'How many missions run at once.',
  unit: null, advanced: false, value: 12, default: 12, source: 'default', overridden: false,
};

const REPLIES: Record<string, Json> = {
  '/api/ui/auth/me': { user: { id: 'u1', email: 'ada@example.test', name: 'Ada' }, prefs: {}, can: {} },
  '/api/ui/capabilities': { edition: 'community', profile: 'full', capabilities: [], modules: [], ui: { hidden: [], home: '/' }, kernel: true, developer: { unsignedPlugins: false } },
  '/api/ui/settings': { settings: [SETTING] },
  '/api/ui/plugins': { plugins: [] },
  '/api/ui/agents': { agents: [{ name: 'website.writer', project: 'website' }] },
  '/api/ui/projects': { projects: [{ slug: 'website', name: 'Website' }] },
  '/api/ui/missions': { missions: [{ id: 'm1', agent_name: 'website.writer', task_id: 't1', task_title: 'Draft the landing page copy', started_at: 10 }] },
  '/api/ui/tasks': { tasks: [] },
};

async function mount(ctx: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div><button id="elsewhere">Page</button>', { url: 'http://localhost/kanban', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'MutationObserver', 'getComputedStyle', 'DocumentFragment', 'CustomEvent', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'sessionStorage']) {
    install(key, key === 'window' ? dom.window : Reflect.get(dom.window, key));
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const asked: string[] = [];
  install('fetch', async (input: string | URL) => {
    const url = String(input);
    asked.push(url);
    const body = REPLIES[url.split('?')[0]!];
    return new Response(JSON.stringify(body ?? {}), { status: body ? 200 : 404, headers: { 'content-type': 'application/json' } });
  });
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  (await import('@/lib/plugin-host/slots')).resetSlotsForTests();
  (await import('@/lib/capabilities')).resetCapabilitiesCacheForTests();
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { SearchBoxHost } = await import('./search-box-host');
  // The panel is loaded on the first opening; the test loads it beforehand so
  // that `next/dynamic` has it at once.
  await import('./search-box-panel');
  const pushed: string[] = [];
  const router = { back() {}, forward() {}, refresh() {}, prefetch() {}, push: (href: string) => { pushed.push(href); }, replace: (href: string) => { pushed.push(href); } };
  const root = createRoot(dom.window.document.getElementById('root')!);
  const act = (fn: () => void | Promise<void>) => React.act(async () => { await fn(); });
  const flush = () => act(async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setTimeout(r, 5)); });
  ctx.after(async () => {
    await act(() => root.unmount());
    await act(() => new Promise((r) => setTimeout(r, 20)));
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  await act(() => { root.render(React.createElement(AppRouterContext.Provider, { value: router as never }, React.createElement(SearchBoxHost))); });
  await flush();
  const doc = dom.window.document;
  const field = () => doc.querySelector<HTMLInputElement>('[data-search-box] [role="combobox"]');
  const key = (target: Element, init: KeyboardEventInit) => act(() => {
    target.dispatchEvent(new dom.window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  });
  const type = async (text: string) => {
    const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value')!.set!;
    await act(() => {
      setter.call(field(), text);
      field()!.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
    // The typed query asks the board's search after a short wait.
    await act(() => new Promise((r) => setTimeout(r, 300)));
    await flush();
  };
  const rows = () => Array.from(doc.querySelectorAll('[role="option"]')).map((row) => row.textContent ?? '');
  return { dom, doc, field, key, type, rows, flush, pushed, asked, act };
}

test('Ctrl+K opens the box from the page; it finds a single setting by a hidden keyword, and Escape gives the focus back', async (t) => {
  const box = await mount(t);
  const elsewhere = box.doc.getElementById('elsewhere')!;
  elsewhere.focus();
  await box.key(elsewhere, { key: 'k', code: 'KeyK', ctrlKey: true });
  await box.flush();
  assert.ok(box.field(), 'the box is open');
  assert.equal(box.doc.activeElement, box.field());
  // At rest: the actions, then the recent work.
  assert.ok(box.rows().some((row) => row.startsWith('New task')));
  assert.ok(box.rows().some((row) => row.startsWith('Draft the landing page copy')), 'recent work at rest');

  // "concurrency" is a hidden keyword of the Settings search (`settingsSearch.rowKeywords`).
  await box.type('concurrency');
  assert.ok(box.rows().some((row) => row.startsWith('Live missions (soft cap)') && row.includes('Settings › Missions')), box.rows().join(' | '));
  await box.key(box.field()!, { key: 'Escape', code: 'Escape' });
  await box.flush();
  assert.equal(box.field(), null, 'closed');
  assert.equal(box.doc.activeElement, elsewhere, 'the focus is back where it was');
});

test('the frame\'s button opens it with timon:open-search; choosing an agent opens its conversation', async (t) => {
  const box = await mount(t);
  const { openSearch } = await import('@/lib/keys');
  await box.act(() => { openSearch(); });
  await box.flush();
  assert.ok(box.field());
  await box.type('writer');
  const agent = Array.from(box.doc.querySelectorAll('[role="option"]')).find((row) => row.getAttribute('data-search-row') === 'agent');
  assert.ok(agent, box.rows().join(' | '));
  await box.act(() => { (agent as HTMLElement).click(); });
  await box.flush();
  assert.equal(box.field(), null);
  assert.ok(box.pushed.some((href) => href.includes('agent=website.writer')), box.pushed.join(' '));
  assert.ok(box.asked.some((url) => url.includes('done_q=writer')), 'a typed query asks the board\'s search of finished tasks');
});
