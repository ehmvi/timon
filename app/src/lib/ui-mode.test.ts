import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  BASIC_NAV_ROUTES,
  DEFAULT_UI_MODE,
  isExpertOnlyRoute,
  isNavRouteShown,
  navHiddenForMode,
  navPinnedForMode,
  parseUiMode,
  uiModeForKey,
  uiModeOf,
} from './ui-mode';
import { ModeSwitchView } from '@/components/mode-switch';

// Sources are compiled with the classic JSX runtime, which reads a global `React`.
(globalThis as { React?: typeof React }).React = React;

test('an account that never chose stays in Expert', () => {
  assert.equal(DEFAULT_UI_MODE, 'expert');
  assert.equal(uiModeOf(null), null);
  assert.equal(uiModeOf(undefined), null);
  assert.equal(uiModeOf({}), null);
});

test('only the two mode names parse', () => {
  assert.equal(parseUiMode('basic'), 'basic');
  assert.equal(parseUiMode('expert'), 'expert');
  assert.equal(parseUiMode('Basic'), null);
  assert.equal(parseUiMode(1), null);
  assert.equal(uiModeOf({ mode: 'basic' }), 'basic');
  assert.equal(uiModeOf({ mode: 'novice' }), null);
  assert.equal(uiModeOf('basic'), null);
});

test('Basic keeps the essential pages in the menu, Expert keeps every one', () => {
  for (const path of BASIC_NAV_ROUTES) assert.ok(isNavRouteShown(path, 'basic'), path);
  for (const path of ['/kanban', '/terminal', '/plugins', '/activity', '/capabilities', '/bots', '/dreams', '/islands/a-1']) {
    assert.equal(isNavRouteShown(path, 'basic'), false, path);
    assert.ok(isNavRouteShown(path, 'expert'), path);
  }
});

test('Basic hides the Expert pages on top of the hidden ones, without losing them', () => {
  const present = ['/', '/agents', '/kanban', '/terminal'];
  assert.deepEqual(navHiddenForMode(['/agents'], present, 'expert'), ['/agents']);
  assert.deepEqual(new Set(navHiddenForMode(['/agents'], present, 'basic')), new Set(['/agents', '/kanban', '/terminal']));
  assert.deepEqual(navHiddenForMode([], [], 'basic'), []);
});

test('the Expert-only screens are told apart from the Basic ones', () => {
  for (const path of ['/kanban', '/terminal', '/plugins', '/activity', '/capabilities', '/bots', '/dreams', '/kanban/board']) {
    assert.ok(isExpertOnlyRoute(path), path);
  }
  for (const path of ['/', '/agents', '/agents/', '/multichat', '/workflows/abc', '/brain', '/notifications', '/chat', '/projects']) {
    assert.equal(isExpertOnlyRoute(path), false, path);
  }
  // `/` is the Cockpit alone, not every path.
  assert.ok(isExpertOnlyRoute('/agentsx'));
});

test('the rail opens pinned in Basic and collapsed in Expert, unless the person chose', () => {
  assert.equal(navPinnedForMode(null, 'basic'), true);
  assert.equal(navPinnedForMode(null, 'expert'), false);
  assert.equal(navPinnedForMode({ hidden: ['/kanban'] }, 'basic'), true);
  assert.equal(navPinnedForMode({ pinned: false }, 'basic'), false);
  assert.equal(navPinnedForMode({ pinned: true }, 'expert'), true);
});

test('the arrows flip the mode, Home and End reach either end', () => {
  assert.equal(uiModeForKey('expert', 'ArrowLeft'), 'basic');
  assert.equal(uiModeForKey('basic', 'ArrowRight'), 'expert');
  assert.equal(uiModeForKey('basic', 'ArrowLeft'), 'expert');
  assert.equal(uiModeForKey('expert', 'ArrowDown'), 'basic');
  assert.equal(uiModeForKey('expert', 'Home'), 'basic');
  assert.equal(uiModeForKey('basic', 'End'), 'expert');
  assert.equal(uiModeForKey('basic', 'Enter'), null);
  assert.equal(uiModeForKey('basic', 'a'), null);
});

test('the switch is a named radio group with the chosen option checked', () => {
  const html = renderToString(React.createElement(ModeSwitchView, { mode: 'basic', onChange: () => {} }));
  assert.match(html, /role="radiogroup"/);
  assert.match(html, /aria-label="[^"]+"/);
  const radios = [...html.matchAll(/<button[^>]*role="radio"[^>]*>([^<]*)<\/button>/g)];
  assert.deepEqual(radios.map((m) => m[1]), ['Basic', 'Expert']);
  assert.match(radios[0]![0], /aria-checked="true"/);
  assert.match(radios[0]![0], /tabindex="0"/i);
  assert.match(radios[1]![0], /aria-checked="false"/);
  assert.match(radios[1]![0], /tabindex="-1"/i);
});

test('the drawer switch gives each option a 44px target', () => {
  const html = renderToString(React.createElement(ModeSwitchView, { mode: 'expert', onChange: () => {}, variant: 'drawer' }));
  const radios = [...html.matchAll(/<button[^>]*role="radio"[^>]*>/g)];
  assert.equal(radios.length, 2);
  for (const [tag] of radios) assert.match(tag, /min-h-\[44px\]/);
});

test('a click picks an option, an arrow key moves to the other one', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  const g = globalThis as Record<string, unknown>;
  const keys = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'KeyboardEvent', 'MouseEvent', 'IS_REACT_ACT_ENVIRONMENT'];
  const saved = new Map(keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const k of keys) {
    const value = k === 'IS_REACT_ACT_ENVIRONMENT' ? true : k === 'window' ? dom.window : (dom.window as unknown as Record<string, unknown>)[k];
    Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  }
  try {
    const { createRoot } = await import('react-dom/client');
    const { act } = await import('react');
    const picked: string[] = [];
    const host = dom.window.document.getElementById('root')!;
    const root = createRoot(host);
    await act(async () => { root.render(React.createElement(ModeSwitchView, { mode: 'expert', onChange: (m) => picked.push(m) })); });
    const basic = host.querySelector<HTMLElement>('[role="radio"]');
    await act(async () => { basic!.click(); });
    const group = host.querySelector('[role="radiogroup"]')!;
    await act(async () => { group.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    await act(async () => { group.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
    assert.deepEqual(picked, ['basic', 'basic']);
    await act(async () => { root.unmount(); });
  } finally {
    dom.window.close();
    for (const [k, d] of saved) {
      if (d) Object.defineProperty(globalThis, k, d);
      else delete g[k];
    }
  }
});
