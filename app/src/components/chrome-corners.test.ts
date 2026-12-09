/**
 * The chrome's corners take the islands' radius from the theme (20px under
 * Timon), 16px when the theme leaves it out, so they always meet the island.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';

Object.defineProperty(globalThis, 'React', { value: React, configurable: true, writable: true });

test('the corners follow --timon-island-radius, 16px by default, and no hard-coded size', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { ChromeCorners } = await import('./chrome-corners');
  const html = renderToStaticMarkup(React.createElement(ChromeCorners));
  const styles = [...html.matchAll(/style="([^"]*)"/g)].map((m) => m[1] ?? '');
  assert.equal(styles.length, 2, 'two corners');
  for (const style of styles) {
    assert.match(style, /width:var\(--timon-island-radius, 16px\)/);
    assert.match(style, /height:var\(--timon-island-radius, 16px\)/);
    assert.match(style, /transparent calc\(var\(--timon-island-radius, 16px\) - 0\.5px\), var\(--timon-chrome-fill\) var\(--timon-island-radius, 16px\)/);
    assert.ok(!/\b16px\)|\b15\.5px/.test(style.replaceAll('var(--timon-island-radius, 16px)', '')), 'no radius left in pixels');
  }
});
