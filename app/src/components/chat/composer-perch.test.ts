/**
 * The mascot perched on the composer (charter v1.6.0, `composer__perch`):
 * when it shows, and how its two hides and their Undo behave.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AgentLook } from '@/components/mascot/agent-look';
import {
  PERCH_HIDDEN_KEY,
  hidePerch,
  perchVisible,
  readPerchHidden,
  resetPerchForTests,
  restorePerch,
  usePerchHidden,
} from './composer-perch';

const look = {} as AgentLook;
const shown = { session: false, always: false };

test('perchVisible: only a mascot head, never dense, never once hidden', () => {
  assert.equal(perchVisible({ identity: { iconUrl: null, look }, dense: false, hidden: shown }), true);
  // A picture, an emoji or an initial: no mascot to perch.
  assert.equal(perchVisible({ identity: { iconUrl: '/api/uploads/a.png', look }, dense: false, hidden: shown }), false);
  assert.equal(perchVisible({ identity: { iconUrl: null, look: null }, dense: false, hidden: shown }), false);
  assert.equal(perchVisible({ identity: null, dense: false, hidden: shown }), false);
  // A dense Multichat cell has no room for it.
  assert.equal(perchVisible({ identity: { iconUrl: null, look }, dense: true, hidden: shown }), false);
  assert.equal(perchVisible({ identity: { iconUrl: null, look }, dense: false, hidden: { session: true, always: false } }), false);
  assert.equal(perchVisible({ identity: { iconUrl: null, look }, dense: false, hidden: { session: false, always: true } }), false);
});

test('readPerchHidden: the stored flag, and a throwing storage reads as shown', () => {
  assert.equal(readPerchHidden({ getItem: (k) => (k === PERCH_HIDDEN_KEY ? '1' : null) }), true);
  assert.equal(readPerchHidden({ getItem: () => null }), false);
  assert.equal(readPerchHidden({ getItem: () => { throw new Error('blocked'); } }), false);
  assert.equal(readPerchHidden(null), false);
});

async function mount() {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'localStorage'] as const) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const seen: Array<{ session: boolean; always: boolean }> = [];
  function Probe() {
    seen.push(usePerchHidden());
    return null;
  }
  const root = createRoot(document.getElementById('root')!);
  await React.act(async () => { root.render(React.createElement(Probe)); });
  return {
    dom,
    last: () => seen[seen.length - 1]!,
    act: (fn: () => void) => React.act(async () => { fn(); }),
    unmount: () => React.act(async () => { root.unmount(); }),
  };
}

test('hide for the session, then Undo: nothing is stored', async () => {
  resetPerchForTests();
  const ui = await mount();
  try {
    assert.deepEqual(ui.last(), { session: false, always: false });
    await ui.act(() => hidePerch(false));
    assert.deepEqual(ui.last(), { session: true, always: false });
    assert.equal(ui.dom.window.localStorage.getItem(PERCH_HIDDEN_KEY), null, 'a session hide is not stored');
    await ui.act(() => restorePerch());
    assert.deepEqual(ui.last(), { session: false, always: false });
  } finally {
    await ui.unmount();
  }
});

test('hide for good is stored, read back, and Undo clears it', async () => {
  resetPerchForTests();
  const ui = await mount();
  try {
    await ui.act(() => hidePerch(true));
    assert.deepEqual(ui.last(), { session: false, always: true });
    assert.equal(ui.dom.window.localStorage.getItem(PERCH_HIDDEN_KEY), '1');
    await ui.act(() => restorePerch());
    assert.deepEqual(ui.last(), { session: false, always: false });
    assert.equal(ui.dom.window.localStorage.getItem(PERCH_HIDDEN_KEY), null);
  } finally {
    await ui.unmount();
  }
});

test('a choice stored by an earlier page hides it from the first client render', async () => {
  resetPerchForTests();
  const ui = await mount();
  try {
    ui.dom.window.localStorage.setItem(PERCH_HIDDEN_KEY, '1');
    // A new page: the module state is fresh, the storage is not.
    resetPerchForTests();
    await ui.unmount();
    const again = await mountWith(ui.dom);
    assert.deepEqual(again.last(), { session: false, always: true });
    await again.unmount();
  } finally {
    ui.dom.window.localStorage.removeItem(PERCH_HIDDEN_KEY);
    resetPerchForTests();
  }
});

async function mountWith(dom: import('jsdom').JSDOM) {
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const seen: Array<{ session: boolean; always: boolean }> = [];
  function Probe() {
    seen.push(usePerchHidden());
    return null;
  }
  const host = dom.window.document.createElement('div');
  dom.window.document.body.append(host);
  const root = createRoot(host);
  await React.act(async () => { root.render(React.createElement(Probe)); });
  return {
    last: () => seen[seen.length - 1]!,
    unmount: () => React.act(async () => { root.unmount(); }),
  };
}
